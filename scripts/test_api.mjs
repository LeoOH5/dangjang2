// 라이브 Supabase 검증: 기능(RPC) + 보안(직접 접근 차단/인젝션 방지)
// 사용: security-hardening.sql 적용 후 `node scripts/test_api.mjs`
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n').filter(l => l.includes('=') && !l.trim().startsWith('#'))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] })
)
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

let pass = 0, fail = 0
const ok = (n, c, extra = '') => { (c ? pass++ : fail++); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${extra ? '  → ' + extra : ''}`) }

async function run() {
  // 사전 점검: 마이그레이션 적용 여부
  const probe = await db.rpc('search_markets', { p_q: '반찬' })
  if (probe.error && /does not exist|schema cache/i.test(probe.error.message)) {
    console.log('\n⚠️  security-hardening.sql 이 아직 적용되지 않았어요.')
    console.log('   Supabase SQL 에디터에서 supabase/migrations/security-hardening.sql 을 실행한 뒤 다시 돌려주세요.\n')
    { process.exitCode = 2; return }
  }

  console.log('=== 1. 카탈로그 읽기 (공개 SELECT) ===')
  const { data: markets } = await db.from('markets').select('*')
  ok('getMarkets', (markets?.length ?? 0) >= 3, `${markets?.length}개`)
  const { data: discs } = await db.from('discounts').select('*, menu_items(*), markets(*)').eq('is_active', true)
  ok('getDiscounts 조인', (discs?.length ?? 0) >= 1 && !!discs?.[0]?.menu_items)

  console.log('\n=== 2. 검색 (RPC, 인젝션 방지) ===')
  ok('search_markets', (probe.data?.length ?? 0) >= 1, `${probe.data?.length}건`)
  const { data: si } = await db.rpc('search_menu_items', { p_q: '떡볶이' })
  ok('search_menu_items', (si?.length ?? 0) >= 1, `${si?.length}건`)
  const { data: inj } = await db.rpc('search_markets', { p_q: 'zzz,id.not.is.null' })
  ok('🔒 검색 인젝션 차단', (inj?.length ?? 0) === 0, `반환 ${inj?.length ?? 0}건(0이어야 함)`)

  console.log('\n=== 3. 사장님 로그인 + 토큰 ===')
  const { data: login } = await db.rpc('login_owner', { p_phone: '010-1234-5678', p_pin: '1234' })
  const owner = Array.isArray(login) ? login[0] : login
  ok('login_owner + 토큰 발급', owner?.id === 'o1' && !!owner?.token, owner?.token ? '토큰 OK' : '토큰 없음')
  ok('login_owner: PIN 노출 안됨', owner && owner.pin_hash === undefined)
  const token = owner?.token
  const { data: bad } = await db.rpc('login_owner', { p_phone: '010-1234-5678', p_pin: '9999' })
  ok('login_owner: 틀린 PIN 거부', (Array.isArray(bad) ? bad.length : bad) ? false : true)

  console.log('\n=== 4. 🔒 직접 접근 차단 (RLS) ===')
  const { data: leakOwners } = await db.from('owners').select('*')
  ok('owners 직접조회 차단', (leakOwners?.length ?? 0) === 0)
  const { data: leakOrders } = await db.from('orders').select('*')
  ok('orders 직접조회 차단(PII)', (leakOrders?.length ?? 0) === 0, `노출 ${leakOrders?.length ?? 0}행`)
  const { error: wMarket } = await db.from('markets').update({ name: 'HACK' }).eq('id', 'm1')
  const { data: chk } = await db.from('markets').select('name').eq('id', 'm1').single()
  ok('markets 직접수정 차단', chk?.name !== 'HACK', wMarket ? '거부' : `현재명=${chk?.name}`)
  const { error: iOrder, data: iOrderData } = await db.from('orders').insert({
    id: 'hack' + Date.now(), ticket_number: 'X-000', market_id: 'm1', market_name: 'x',
    items: [], total_price: 0, customer_name: 'x', customer_phone: 'x', status: 'pending',
  }).select()
  ok('orders 직접삽입 차단', !!iOrder || (iOrderData?.length ?? 0) === 0)
  const { error: iDisc } = await db.from('discounts').insert({
    id: 'hd' + Date.now(), menu_item_id: 'mi1', market_id: 'm1', discount_percent: 99,
    discounted_price: 1, end_time: '23:59', quantity: 1, sold_count: 0, is_active: true,
  }).select()
  const { data: dchk } = await db.from('discounts').select('discount_percent').eq('menu_item_id', 'mi1').eq('discount_percent', 99)
  ok('discounts 직접삽입 차단', (dchk?.length ?? 0) === 0)
  const { error: sess } = await db.rpc('_new_session', { p_owner_id: 'o1' })
  ok('_new_session 익명호출 차단', !!sess, sess?.message?.slice(0, 40))

  console.log('\n=== 5. 주문 흐름 (RPC) ===')
  const { data: created, error: cErr } = await db.rpc('create_order', {
    p_market_id: 'm1', p_items: [{ menuItemName: '잡채', quantity: 2, discountedPrice: 5600 }],
    p_total_price: 11200, p_customer_name: '홍길동', p_customer_phone: '010-0000-0000',
  })
  const co = Array.isArray(created) ? created[0] : created
  ok('create_order', !cErr && !!co?.id, cErr?.message || `id=${co?.id?.slice(0, 8)}.. ticket=${co?.ticket_number}`)
  const orderId = co?.id
  ok('주문 ID 추측불가(16바이트hex)', !!orderId && /^[0-9a-f]{32}$/.test(orderId))
  const { data: got } = await db.rpc('get_order', { p_id: orderId })
  ok('get_order(정확한 id)', (Array.isArray(got) ? got[0] : got)?.id === orderId)

  console.log('\n=== 6. 사장님 주문/메뉴/할인 (토큰 RPC) ===')
  const { data: myOrders } = await db.rpc('owner_get_orders', { p_token: token })
  ok('owner_get_orders', (myOrders?.length ?? 0) >= 1, `${myOrders?.length}건`)
  const { error: noTok } = await db.rpc('owner_get_orders', { p_token: 'INVALID' })
  ok('🔒 잘못된 토큰 거부', !!noTok)
  const { error: stErr } = await db.rpc('owner_update_order_status', { p_token: token, p_order_id: orderId, p_status: 'ready' })
  const { data: stChk } = await db.rpc('get_order', { p_id: orderId })
  ok('owner_update_order_status', !stErr && (Array.isArray(stChk) ? stChk[0] : stChk)?.status === 'ready')

  const { data: miId, error: miErr } = await db.rpc('owner_add_menu_item', {
    p_token: token, p_market_id: 'm1', p_name: '테스트메뉴', p_original_price: 7000, p_description: 't',
  })
  ok('owner_add_menu_item', !miErr && !!miId)
  const { error: setErr } = await db.rpc('owner_set_discount', {
    p_token: token, p_menu_item_id: miId, p_market_id: 'm1', p_discount_percent: 25, p_end_time: '21:00', p_quantity: 4,
  })
  ok('owner_set_discount', !setErr)
  await db.rpc('owner_delete_menu_item', { p_token: token, p_id: miId }) // 할인은 cascade 삭제
  const { data: gone } = await db.from('menu_items').select('id').eq('id', miId)
  ok('owner_delete_menu_item', (gone?.length ?? 0) === 0)

  // 다른 가게(m2) 메뉴를 o1 토큰으로 건드릴 수 있나?
  const { error: crossErr } = await db.rpc('owner_set_discount', {
    p_token: token, p_menu_item_id: 'mi4', p_market_id: 'm2', p_discount_percent: 90, p_end_time: '21:00', p_quantity: 1,
  })
  ok('🔒 타 가게 권한 침범 차단', !!crossErr, crossErr?.message?.slice(0, 30))

  // 테스트 주문 취소(삭제는 anon 불가 → 상태만 정리)
  await db.rpc('owner_update_order_status', { p_token: token, p_order_id: orderId, p_status: 'cancelled' })

  console.log(`\n================  결과: ${pass} PASS / ${fail} FAIL  ================`)
  { process.exitCode = fail ? 1 : 0; return }
}
run().catch(e => { console.error('스크립트 오류:', e); process.exitCode = 1 })
