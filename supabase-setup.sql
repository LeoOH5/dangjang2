-- 당장 — 새 Supabase 프로젝트 1회용 셋업 스크립트 (보안 반영 버전)
-- 사용법: Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run.
-- (무료플랜 프로젝트가 비활성화/삭제됐을 때 새 프로젝트에 이 파일 하나만 실행하면 됨)

create extension if not exists pgcrypto with schema extensions;

-- ── 깨끗하게 재실행 가능하도록 기존 객체 제거 ──────────────────
drop function if exists login_owner(text, text);
drop function if exists register_owner(text, text, text);
drop table if exists discounts cascade;
drop table if exists menu_items cascade;
drop table if exists orders cascade;
drop table if exists markets cascade;
drop table if exists owners cascade;

-- ── 테이블 ────────────────────────────────────────────────────
create table markets (
  id text primary key,
  name text not null,
  market_name text not null,
  category text not null,
  address text not null,
  phone text not null,
  description text default '',
  owner_id text not null,
  is_open boolean default true,
  rating numeric default 0,
  order_count integer default 0,
  created_at timestamptz default now()
);

create table menu_items (
  id text primary key,
  market_id text references markets(id) on delete cascade,
  name text not null,
  original_price integer not null,
  description text default '',
  is_available boolean default true,
  created_at timestamptz default now()
);

create table discounts (
  id text primary key,
  menu_item_id text references menu_items(id) on delete cascade,
  market_id text references markets(id) on delete cascade,
  discount_percent integer not null,
  discounted_price integer not null,
  end_time text not null,
  quantity integer not null,
  sold_count integer default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table orders (
  id text primary key,
  ticket_number text not null,
  market_id text references markets(id),
  market_name text not null,
  items jsonb not null,
  total_price integer not null,
  customer_name text not null,
  customer_phone text not null,
  status text default 'pending',
  created_at timestamptz default now()
);

-- owners: PIN은 평문 대신 해시(pin_hash)로 저장
create table owners (
  id text primary key,
  name text not null,
  phone text not null unique,
  pin_hash text not null,
  market_id text,
  created_at timestamptz default now()
);

-- ── 보안: owners 직접 접근 차단 (RLS on + 정책 없음) ───────────
-- 카탈로그/주문은 현재 anon 키 직접 호출로 동작하므로 RLS off 유지.
-- (사장님 쓰기 권한 강화 = 완전 인증은 추후 2단계, TODO.md 참고)
alter table owners enable row level security;

-- ── 로그인/가입 RPC (owners 비노출 + PIN 해시 검증) ───────────
create or replace function login_owner(p_phone text, p_pin text)
returns table (id text, name text, phone text, market_id text)
language sql security definer set search_path = public, extensions as $$
  select o.id, o.name, o.phone, o.market_id
  from owners o
  where o.phone = p_phone and o.pin_hash = extensions.crypt(p_pin, o.pin_hash);
$$;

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

-- ── 시드 데이터 (PIN은 해시로 저장) ───────────────────────────
insert into owners (id, name, phone, pin_hash) values
  ('o1', '김순희', '010-1234-5678', extensions.crypt('1234', extensions.gen_salt('bf'))),
  ('o2', '박철수', '010-2345-6789', extensions.crypt('2345', extensions.gen_salt('bf'))),
  ('o3', '이영자', '010-3456-7890', extensions.crypt('3456', extensions.gen_salt('bf')));

insert into markets (id, name, market_name, category, address, phone, description, owner_id, rating, order_count) values
  ('m1', '할매손 반찬가게', '광장시장', '반찬', '서울 종로구 창경궁로 88', '010-1234-5678', '30년 전통 할매 손맛 반찬', 'o1', 4.8, 342),
  ('m2', '과일천국', '남대문시장', '과일', '서울 중구 남대문시장4길 21', '010-2345-6789', '매일 새벽 직배송 신선 과일', 'o2', 4.6, 218),
  ('m3', '떡볶이명가', '통인시장', '분식', '서울 종로구 자하문로15길 18', '010-3456-7890', '50년 비법 양념 떡볶이', 'o3', 4.9, 567);

update owners set market_id = 'm1' where id = 'o1';
update owners set market_id = 'm2' where id = 'o2';
update owners set market_id = 'm3' where id = 'o3';

insert into menu_items (id, market_id, name, original_price, description) values
  ('mi1', 'm1', '시금치나물', 5000, '신선한 시금치로 만든 나물'),
  ('mi2', 'm1', '잡채', 8000, '당면과 각종 야채 잡채'),
  ('mi3', 'm1', '김치전', 6000, '바삭한 김치전 한판'),
  ('mi4', 'm2', '딸기 1kg', 15000, '제철 국산 딸기'),
  ('mi5', 'm2', '바나나 한 손', 4000, '수입 바나나 한 손'),
  ('mi6', 'm3', '떡볶이 1인분', 4000, '쫄깃한 떡볶이 1인분'),
  ('mi7', 'm3', '순대', 3500, '당면 가득 순대 한 접시'),
  ('mi8', 'm3', '어묵탕', 3000, '따뜻한 어묵탕');

insert into discounts (id, menu_item_id, market_id, discount_percent, discounted_price, end_time, quantity, sold_count) values
  ('d1', 'mi1', 'm1', 40, 3000, '20:00', 5, 2),
  ('d2', 'mi2', 'm1', 30, 5600, '19:30', 3, 1),
  ('d3', 'mi4', 'm2', 50, 7500, '19:00', 8, 3),
  ('d4', 'mi6', 'm3', 30, 2800, '20:30', 10, 4),
  ('d5', 'mi7', 'm3', 20, 2800, '20:30', 6, 2);
