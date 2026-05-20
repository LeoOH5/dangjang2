-- 당장토스 Supabase 스키마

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

create table owners (
  id text primary key,
  name text not null,
  phone text not null unique,
  pin text not null,
  market_id text,
  created_at timestamptz default now()
);

-- order_count 증가 함수
create or replace function increment_order_count(market_id text)
returns void as $$
  update markets set order_count = order_count + 1 where id = market_id;
$$ language sql;

-- RLS 비활성화 (service_role key 사용)
alter table markets disable row level security;
alter table menu_items disable row level security;
alter table discounts disable row level security;
alter table orders disable row level security;
alter table owners disable row level security;

-- 시드 데이터
insert into owners (id, name, phone, pin) values
  ('o1', '김순희', '010-1234-5678', '1234'),
  ('o2', '박철수', '010-2345-6789', '2345'),
  ('o3', '이영자', '010-3456-7890', '3456');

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
