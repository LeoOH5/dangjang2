-- 사장님 토스 로그인 전환용 마이그레이션
-- owners 를 phone+PIN 식별에서 토스 userKey 화이트리스트 식별로 확장한다.
-- (기존 phone/pin_hash 컬럼은 웹/개발 폴백용으로 당분간 유지)

-- 1) 토스 userKey 컬럼 추가 (입점 승인 시 운영자가 채워 넣음)
alter table owners add column if not exists toss_user_key text unique;

-- 2) toss_user_key 로 사장님 조회하는 RPC는 Edge Function(service_role)에서
--    직접 select 하므로 별도 RPC 불필요. (anon 키로는 owners 접근 차단 상태 유지)

-- 3) (선택) 입점 신청 테이블 — 사장님이 신청하면 운영자가 승인 시
--    owners.toss_user_key 를 채우는 운영 플로우용.
create table if not exists owner_applications (
  id text primary key,
  -- 신청 시점엔 userKey를 모를 수 있어 nullable. 참고용 익명키만 저장될 수 있음.
  -- 운영자가 승인 시 사장님의 실제 userKey를 owners.toss_user_key에 채워 넣는다.
  toss_user_key text,
  shop_name text,
  contact text,
  status text not null default 'pending', -- pending | approved | rejected
  created_at timestamptz default now()
);
alter table owner_applications enable row level security;
-- 신청 insert 만 허용하고 조회/수정은 운영자(service_role)만:
drop policy if exists "anyone can apply" on owner_applications;
create policy "anyone can apply" on owner_applications
  for insert to anon with check (true);
