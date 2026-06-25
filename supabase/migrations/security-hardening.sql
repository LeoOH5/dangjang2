-- ============================================================================
-- 당장 — 보안 하드닝 마이그레이션 (RLS + 인증 RPC)
-- Supabase SQL 에디터에 통째로 붙여넣고 Run. (재실행 가능하도록 idempotent)
--
-- 원칙:
--   - 카탈로그(markets/menu_items/discounts): 공개 읽기(SELECT)만 허용, 쓰기는 RPC만
--   - orders: anon 직접 접근 전면 차단. 생성/조회/상태변경은 RPC로만
--   - 사장님 쓰기: 로그인 시 발급한 "세션 토큰"으로 RPC 안에서 본인 가게 검증
--   - owners: 기존대로 직접 접근 차단(RLS on, 정책 없음) + 로그인/가입 RPC
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ── 1. 카탈로그: RLS on + 공개 읽기 정책 ───────────────────────
alter table markets    enable row level security;
alter table menu_items enable row level security;
alter table discounts  enable row level security;

drop policy if exists "public read markets"    on markets;
drop policy if exists "public read menu_items" on menu_items;
drop policy if exists "public read discounts"  on discounts;
create policy "public read markets"    on markets    for select to anon, authenticated using (true);
create policy "public read menu_items" on menu_items for select to anon, authenticated using (true);
create policy "public read discounts"  on discounts  for select to anon, authenticated using (true);
-- INSERT/UPDATE/DELETE 정책 없음 → anon 직접 쓰기 차단 (RPC만 가능)

-- ── 2. orders: RLS on, 정책 없음 → 직접 접근 전면 차단 ─────────
alter table orders enable row level security;
-- (생성/조회/상태변경은 아래 SECURITY DEFINER RPC로만)

-- ── 3. 사장님 세션 토큰 ────────────────────────────────────────
create table if not exists owner_sessions (
  token text primary key,
  owner_id text not null references owners(id) on delete cascade,
  created_at timestamptz default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
alter table owner_sessions enable row level security; -- 정책 없음 → definer 함수만 접근

-- ── 4. 입점 신청 (없으면 생성) + toss_user_key 컬럼 ────────────
alter table owners add column if not exists toss_user_key text unique;

create table if not exists owner_applications (
  id text primary key default encode(extensions.gen_random_bytes(8), 'hex'),
  toss_user_key text,
  shop_name text,
  contact text,
  status text not null default 'pending',
  created_at timestamptz default now()
);
alter table owner_applications enable row level security;
drop policy if exists "anyone can apply" on owner_applications;
create policy "anyone can apply" on owner_applications
  for insert to anon, authenticated with check (
    -- 최소 검증: 길이 제한 (스팸/과대 입력 방지)
    char_length(coalesce(shop_name, '')) between 1 and 100 and
    char_length(coalesce(contact, ''))   between 1 and 200
  );

-- ── 5. 내부 헬퍼 (PUBLIC 실행 권한 박탈 — 매우 중요) ──────────
create or replace function _new_session(p_owner_id text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare t text;
begin
  t := encode(extensions.gen_random_bytes(24), 'hex');
  insert into owner_sessions (token, owner_id) values (t, p_owner_id);
  return t;
end;
$$;
revoke execute on function _new_session(text) from public, anon, authenticated;

create or replace function _owner_id_from_token(p_token text)
returns text language sql security definer set search_path = public as $$
  select owner_id from owner_sessions where token = p_token and expires_at > now();
$$;
revoke execute on function _owner_id_from_token(text) from public, anon, authenticated;

-- ── 6. 로그인/가입 RPC (토큰 발급하도록 갱신) ─────────────────
drop function if exists login_owner(text, text);
create or replace function login_owner(p_phone text, p_pin text)
returns table (id text, name text, phone text, market_id text, token text)
language plpgsql security definer set search_path = public, extensions as $$
declare rec owners;
begin
  -- 테이블 컬럼을 명시 한정(owners.*)해야 RETURNS TABLE 출력 컬럼과 안 겹침
  select * into rec from owners
  where owners.phone = p_phone and owners.pin_hash = extensions.crypt(p_pin, owners.pin_hash);
  if not found then return; end if;
  return query select rec.id, rec.name, rec.phone, rec.market_id, _new_session(rec.id);
end;
$$;

drop function if exists register_owner(text, text, text);
create or replace function register_owner(p_name text, p_phone text, p_pin text)
returns table (id text, name text, phone text, market_id text, token text)
language plpgsql security definer set search_path = public, extensions as $$
declare new_id text;
begin
  if exists (select 1 from owners o where o.phone = p_phone) then
    raise exception '이미 등록된 전화번호입니다';
  end if;
  new_id := substr(md5(random()::text || clock_timestamp()::text), 1, 16);
  insert into owners (id, name, phone, pin_hash)
  values (new_id, p_name, p_phone, extensions.crypt(p_pin, extensions.gen_salt('bf')));
  return query select new_id, p_name, p_phone, null::text, _new_session(new_id);
end;
$$;
grant execute on function login_owner(text, text)          to anon, authenticated;
grant execute on function register_owner(text, text, text) to anon, authenticated;

-- ── 7. 손님 주문 RPC ───────────────────────────────────────────
create or replace function create_order(
  p_market_id text, p_items jsonb, p_total_price integer,
  p_customer_name text, p_customer_phone text
) returns table (id text, ticket_number text, status text)
language plpgsql security definer set search_path = public, extensions as $$
declare new_id text; tkt text; mname text;
begin
  if p_total_price is null or p_total_price < 0 or p_total_price > 100000000 then
    raise exception '잘못된 결제 금액입니다';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception '주문 항목이 없습니다';
  end if;
  select name into mname from markets where markets.id = p_market_id;
  if mname is null then raise exception '존재하지 않는 가게입니다'; end if;

  new_id := encode(extensions.gen_random_bytes(16), 'hex'); -- 추측 불가능한 ID
  tkt := chr(65 + floor(random() * 8)::int) || '-' || lpad(floor(random() * 1000)::text, 3, '0');
  insert into orders (id, ticket_number, market_id, market_name, items, total_price, customer_name, customer_phone, status)
  values (new_id, tkt, p_market_id, mname, p_items, p_total_price,
          left(coalesce(p_customer_name, ''), 50), left(coalesce(p_customer_phone, ''), 30), 'pending');
  update markets set order_count = order_count + 1 where markets.id = p_market_id;
  return query select new_id, tkt, 'pending'::text;
end;
$$;
grant execute on function create_order(text, jsonb, integer, text, text) to anon, authenticated;

-- 주문 단건 조회: 추측 불가능한 정확한 id 를 아는 사람만 (본인 주문 캡빌리티)
create or replace function get_order(p_id text)
returns setof orders
language sql security definer set search_path = public as $$
  select * from orders where id = p_id;
$$;
grant execute on function get_order(text) to anon, authenticated;

-- ── 8. 사장님 주문 RPC (토큰 인증) ─────────────────────────────
create or replace function owner_get_orders(p_token text)
returns setof orders
language plpgsql security definer set search_path = public as $$
declare oid text; mkt text;
begin
  oid := _owner_id_from_token(p_token);
  if oid is null then raise exception '인증이 필요합니다'; end if;
  select market_id into mkt from owners where id = oid;
  return query select * from orders where market_id = mkt order by created_at desc;
end;
$$;
grant execute on function owner_get_orders(text) to anon, authenticated;

create or replace function owner_update_order_status(p_token text, p_order_id text, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare oid text; mkt text;
begin
  oid := _owner_id_from_token(p_token);
  if oid is null then raise exception '인증이 필요합니다'; end if;
  if p_status not in ('pending','confirmed','ready','completed','cancelled') then
    raise exception '잘못된 상태입니다';
  end if;
  select market_id into mkt from owners where id = oid;
  update orders set status = p_status where id = p_order_id and market_id = mkt;
end;
$$;
grant execute on function owner_update_order_status(text, text, text) to anon, authenticated;

-- ── 9. 사장님 카탈로그 RPC (토큰 인증 + 본인 가게 검증) ───────
create or replace function owner_create_market(
  p_token text, p_name text, p_market_name text, p_category text,
  p_address text, p_phone text, p_description text
) returns text language plpgsql security definer set search_path = public, extensions as $$
declare oid text; new_id text;
begin
  oid := _owner_id_from_token(p_token);
  if oid is null then raise exception '인증이 필요합니다'; end if;
  new_id := encode(extensions.gen_random_bytes(8), 'hex');
  insert into markets (id, name, market_name, category, address, phone, description, owner_id, is_open, rating, order_count)
  values (new_id, p_name, p_market_name, p_category, p_address, p_phone, coalesce(p_description,''), oid, true, 0, 0);
  update owners set market_id = new_id where id = oid;
  return new_id;
end;
$$;
grant execute on function owner_create_market(text, text, text, text, text, text, text) to anon, authenticated;

-- 부분 수정 허용: null 인 값은 기존값 유지 (COALESCE)
create or replace function owner_update_market(
  p_token text, p_market_id text, p_name text, p_market_name text, p_category text,
  p_address text, p_phone text, p_description text, p_is_open boolean
) returns void language plpgsql security definer set search_path = public as $$
declare oid text;
begin
  oid := _owner_id_from_token(p_token);
  if oid is null then raise exception '인증이 필요합니다'; end if;
  if not exists (select 1 from markets where id = p_market_id and owner_id = oid) then
    raise exception '본인 가게가 아닙니다';
  end if;
  update markets set
    name        = coalesce(p_name, name),
    market_name = coalesce(p_market_name, market_name),
    category    = coalesce(p_category, category),
    address     = coalesce(p_address, address),
    phone       = coalesce(p_phone, phone),
    description = coalesce(p_description, description),
    is_open     = coalesce(p_is_open, is_open)
  where id = p_market_id;
end;
$$;
grant execute on function owner_update_market(text, text, text, text, text, text, text, text, boolean) to anon, authenticated;

create or replace function owner_add_menu_item(
  p_token text, p_market_id text, p_name text, p_original_price integer, p_description text
) returns text language plpgsql security definer set search_path = public, extensions as $$
declare oid text; new_id text;
begin
  oid := _owner_id_from_token(p_token);
  if oid is null then raise exception '인증이 필요합니다'; end if;
  if not exists (select 1 from markets where id = p_market_id and owner_id = oid) then
    raise exception '본인 가게가 아닙니다';
  end if;
  if p_original_price is null or p_original_price < 0 then raise exception '잘못된 가격입니다'; end if;
  new_id := encode(extensions.gen_random_bytes(8), 'hex');
  insert into menu_items (id, market_id, name, original_price, description, is_available)
  values (new_id, p_market_id, p_name, p_original_price, coalesce(p_description,''), true);
  return new_id;
end;
$$;
grant execute on function owner_add_menu_item(text, text, text, integer, text) to anon, authenticated;

create or replace function owner_delete_menu_item(p_token text, p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare oid text;
begin
  oid := _owner_id_from_token(p_token);
  if oid is null then raise exception '인증이 필요합니다'; end if;
  delete from menu_items mi
  where mi.id = p_id
    and exists (select 1 from markets m where m.id = mi.market_id and m.owner_id = oid);
  -- 연결 할인은 FK on delete cascade 로 함께 삭제됨
end;
$$;
grant execute on function owner_delete_menu_item(text, text) to anon, authenticated;

create or replace function owner_set_discount(
  p_token text, p_menu_item_id text, p_market_id text,
  p_discount_percent integer, p_end_time text, p_quantity integer
) returns void language plpgsql security definer set search_path = public, extensions as $$
declare oid text; orig integer; dprice integer;
begin
  oid := _owner_id_from_token(p_token);
  if oid is null then raise exception '인증이 필요합니다'; end if;
  if not exists (select 1 from markets where id = p_market_id and owner_id = oid) then
    raise exception '본인 가게가 아닙니다';
  end if;
  select original_price into orig from menu_items where id = p_menu_item_id and market_id = p_market_id;
  if orig is null then raise exception '메뉴를 찾을 수 없습니다'; end if;
  if p_discount_percent < 0 or p_discount_percent > 100 then raise exception '할인율이 잘못됐습니다'; end if;
  dprice := round(orig * (1 - p_discount_percent / 100.0));
  delete from discounts where menu_item_id = p_menu_item_id;
  insert into discounts (id, menu_item_id, market_id, discount_percent, discounted_price, end_time, quantity, sold_count, is_active)
  values (encode(extensions.gen_random_bytes(8),'hex'), p_menu_item_id, p_market_id, p_discount_percent, dprice, p_end_time, p_quantity, 0, true);
end;
$$;
grant execute on function owner_set_discount(text, text, text, integer, text, integer) to anon, authenticated;

create or replace function owner_delete_discount(p_token text, p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare oid text;
begin
  oid := _owner_id_from_token(p_token);
  if oid is null then raise exception '인증이 필요합니다'; end if;
  delete from discounts d
  where d.id = p_id
    and exists (select 1 from markets m where m.id = d.market_id and m.owner_id = oid);
end;
$$;
grant execute on function owner_delete_discount(text, text) to anon, authenticated;

-- ── 10. 검색 RPC (필터 인젝션 방지 — ILIKE 바인드) ────────────
create or replace function search_markets(p_q text)
returns setof markets
language sql security definer set search_path = public as $$
  select * from markets
  where name ilike '%' || p_q || '%'
     or market_name ilike '%' || p_q || '%'
     or category ilike '%' || p_q || '%';
$$;
grant execute on function search_markets(text) to anon, authenticated;

create or replace function search_menu_items(p_q text)
returns setof menu_items
language sql security definer set search_path = public as $$
  select * from menu_items
  where is_available = true
    and (name ilike '%' || p_q || '%' or description ilike '%' || p_q || '%');
$$;
grant execute on function search_menu_items(text) to anon, authenticated;
