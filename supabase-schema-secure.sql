-- 당장 — 보안 하드닝 (1단계: 사장님 자격증명 보호)
-- ⚠️ Supabase 대시보드 SQL 에디터에서 실행. (Supabase 계정 접근 필요)
--
-- 목적: 가장 치명적인 구멍만 외과적으로 차단한다.
--   - 문제: RLS off + anon 키 직접 호출 → 누구나 owners 테이블의
--           전 상인 전화번호+PIN(평문)을 읽을 수 있었음 (대량 개인정보 유출).
--   - 해결: owners 직접 접근 차단 + 로그인/가입을 SECURITY DEFINER RPC로만,
--           PIN은 bcrypt 해시로 저장.
-- 이 스크립트는 카탈로그(markets/menu_items/discounts)와 orders는 건드리지 않아
-- 기존 앱 동작을 깨지 않는다. (그쪽 쓰기 권한 강화는 2단계=완전 인증에서.)

create extension if not exists pgcrypto with schema extensions;

-- ── owners: 직접 접근 전면 차단 ──────────────────────────────
alter table owners enable row level security;
-- 정책을 만들지 않음 → anon 키로 select/insert/update/delete 모두 불가.
-- 접근은 아래 SECURITY DEFINER 함수들을 통해서만 가능.

-- ── PIN → 해시 컬럼으로 마이그레이션 ─────────────────────────
alter table owners add column if not exists pin_hash text;
update owners set pin_hash = extensions.crypt(pin, extensions.gen_salt('bf'))
  where pin_hash is null and pin is not null;
alter table owners drop column if exists pin;

-- ── 로그인 RPC (owners를 노출하지 않고 검증, PIN은 해시 비교) ──
create or replace function login_owner(p_phone text, p_pin text)
returns table (id text, name text, phone text, market_id text)
language sql security definer set search_path = public, extensions as $$
  select o.id, o.name, o.phone, o.market_id
  from owners o
  where o.phone = p_phone and o.pin_hash = extensions.crypt(p_pin, o.pin_hash);
$$;

-- ── 가입 RPC ────────────────────────────────────────────────
create or replace function register_owner(p_name text, p_phone text, p_pin text)
returns table (id text, name text, phone text, market_id text)
language plpgsql security definer set search_path = public, extensions as $$
declare new_id text;
begin
  if exists (select 1 from owners o where o.phone = p_phone) then
    raise exception '이미 등록된 전화번호입니다';
  end if;
  new_id := substr(md5(random()::text || clock_timestamp()::text), 1, 16);
  insert into owners (id, name, phone, pin_hash)
  values (new_id, p_name, p_phone, extensions.crypt(p_pin, extensions.gen_salt('bf')));
  return query select new_id, p_name, p_phone, null::text;
end;
$$;

grant execute on function login_owner(text, text)          to anon;
grant execute on function register_owner(text, text, text) to anon;

-- ──────────────────────────────────────────────────────────────
-- ⚠️ 아직 남은 한계 (2단계=완전 인증에서 해결):
--   카탈로그/주문의 쓰기(가게·메뉴·할인 등록/수정, 주문상태 변경)는
--   여전히 anon 키로 직접 수행되어, 악의적 사용자가 임의로 조작 가능.
--   세션 토큰 기반 인증(Supabase Auth) 또는 쓰기 전용 서버 RPC 도입 필요.
