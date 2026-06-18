// 라이브 Supabase에 대해 앱의 모든 데이터 기능을 lib/api.ts와 동일하게 검증
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'

// .env.local 로드
const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n').filter(l => l.includes('=') && !l.trim().startsWith('#'))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] })
)
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

let pass = 0, fail = 0
const ok = (n, c, extra = '') => { (c ? pass++ : fail++); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${extra ? '  → ' + extra : ''}`) }
const rid = () => Math.random().toString(36).slice(2, 10)

// 동일 헬퍼
const genId = () => rid() + rid()
const genTicket = () => 'A' + Math.floor(100 + Math.random() * 900)

async function run() {
  console.log('=== 1. 카탈로그 읽기 ===')
  const { data: markets } = await db.from('markets').select('*')
  ok('getMarkets: 시장 목록', (markets?.length ?? 0) >= 3, `${markets?.length}개`)

  const { data: discs } = await db.from('discounts').select('*, menu_items(*), markets(*)').eq('is_active', true)
  ok('getDiscounts: 할인+조인', (discs?.length ?? 0) >= 1 && !!discs?.[0]?.menu_items && !!discs?.[0]?.markets,
    `${discs?.length}건, 조인 ${discs?.[0]?.menu_items?.name}/${discs?.[0]?.markets?.name}`)

  const { data: detail } = await db.from('markets').select('*').eq('id', 'm1').single()
  ok('getMarket: 단건 상세', detail?.id === 'm1', detail?.name)

  const { data: items } = await db.from('menu_items').select('*').eq('market_id', 'm1').eq('is_available', true)
  ok('getMenuItems: 메뉴', (items?.length ?? 0) >= 1, `${items?.length}개`)

  console.log('\n=== 2. 검색 ===')
  const { data: sm } = await db.from('markets').select('*').or('name.ilike.%반찬%,market_name.ilike.%반찬%,category.ilike.%반찬%')
  ok('search: 시장 검색', (sm?.length ?? 0) >= 1, `${sm?.length}건`)
  const { data: si } = await db.from('menu_items').select('*, markets(*), discounts(*)').or('name.ilike.%떡볶이%,description.ilike.%떡볶이%').eq('is_available', true)
  ok('search: 메뉴 검색', (si?.length ?? 0) >= 1, `${si?.length}건`)

  console.log('\n=== 3. 사장님 인증(RPC) ===')
  const { data: login } = await db.rpc('login_owner', { p_phone: '010-1234-5678', p_pin: '1234' })
  const owner = Array.isArray(login) ? login[0] : login
  ok('loginOwner: 올바른 PIN', owner?.id === 'o1', `${owner?.name}, market=${owner?.market_id}`)
  ok('loginOwner: PIN 노출 안됨', owner && owner.pin_hash === undefined && owner.pin === undefined)

  const { data: badLogin } = await db.rpc('login_owner', { p_phone: '010-1234-5678', p_pin: '9999' })
  ok('loginOwner: 틀린 PIN 거부', (Array.isArray(badLogin) ? badLogin.length : badLogin) ? false : true)

  const newPhone = '010-' + Math.floor(1000 + Math.random() * 9000) + '-' + Math.floor(1000 + Math.random() * 9000)
  const { data: reg, error: regErr } = await db.rpc('register_owner', { p_name: '테스트사장', p_phone: newPhone, p_pin: '4321' })
  const newOwner = Array.isArray(reg) ? reg[0] : reg
  ok('registerOwner: 신규 가입', !regErr && !!newOwner?.id, regErr?.message || newOwner?.id)
  // 가입이 실제로 성공했을 때만 후속 검증 (가짜 통과 방지)
  const { data: reLogin } = await db.rpc('login_owner', { p_phone: newPhone, p_pin: '4321' })
  const reLoginOwner = Array.isArray(reLogin) ? reLogin[0] : reLogin
  ok('registerOwner: 가입 후 로그인', !!newOwner?.id && reLoginOwner?.id === newOwner?.id)
  const { error: dupErr } = await db.rpc('register_owner', { p_name: 'X', p_phone: newPhone, p_pin: '0000' })
  ok('registerOwner: 중복 전화번호 거부', !!newOwner?.id && /등록된 전화번호/.test(dupErr?.message || ''), dupErr?.message)

  console.log('\n=== 4. 보안: owners 직접 접근 차단 ===')
  const { data: leak } = await db.from('owners').select('*')
  ok('owners 테이블 직접 조회 차단(RLS)', (leak?.length ?? 0) === 0, `노출 행=${leak?.length ?? 0}`)

  console.log('\n=== 5. 주문 흐름 ===')
  const orderId = genId()
  const { data: order, error: ordErr } = await db.from('orders').insert({
    id: orderId, ticket_number: genTicket(), market_id: 'm1', market_name: '할매손 반찬가게',
    items: [{ menuItemName: '잡채', quantity: 2, discountedPrice: 5600 }],
    total_price: 11200, customer_name: '홍길동', customer_phone: '010-0000-0000', status: 'pending',
  }).select().single()
  ok('createOrder: 주문 생성', !ordErr && order?.id === orderId, order?.ticket_number)

  const { data: got } = await db.from('orders').select('*').eq('id', orderId).single()
  ok('getOrder: 주문 조회', got?.id === orderId, got?.status)

  await db.from('orders').update({ status: 'ready' }).eq('id', orderId)
  const { data: upd } = await db.from('orders').select('status').eq('id', orderId).single()
  ok('updateOrderStatus: 상태 변경', upd?.status === 'ready')

  const { data: byMarket } = await db.from('orders').select('*').eq('market_id', 'm1').order('created_at', { ascending: false })
  ok('getOrdersByMarket: 가게 주문목록', (byMarket?.length ?? 0) >= 1, `${byMarket?.length}건`)

  console.log('\n=== 6. 사장님 메뉴/할인 관리 ===')
  const miId = genId()
  const { data: mi, error: miErr } = await db.from('menu_items').insert({
    id: miId, market_id: 'm1', name: '테스트메뉴', original_price: 7000, description: 'test', is_available: true,
  }).select().single()
  ok('addMenuItem: 메뉴 추가', !miErr && mi?.id === miId)

  const dId = genId()
  const { error: setErr } = await db.from('discounts').insert({
    id: dId, menu_item_id: miId, market_id: 'm1', discount_percent: 25,
    discounted_price: 5250, end_time: '21:00', quantity: 4, sold_count: 0, is_active: true,
  })
  ok('setDiscount: 할인 설정', !setErr)

  await db.from('discounts').delete().eq('id', dId)
  await db.from('menu_items').delete().eq('id', miId)
  const { data: gone } = await db.from('menu_items').select('id').eq('id', miId)
  ok('deleteMenuItem/Discount: 정리', (gone?.length ?? 0) === 0)

  console.log('\n=== 7. 가게 정보 수정 ===')
  const { error: updMErr } = await db.from('markets').update({ description: '수정테스트 ' + rid() }).eq('id', 'm1')
  ok('updateMarket: 가게 수정', !updMErr)

  // 테스트 주문 정리
  await db.from('orders').delete().eq('id', orderId)

  console.log(`\n================  결과: ${pass} PASS / ${fail} FAIL  ================`)
  process.exit(fail ? 1 : 0)
}
run().catch(e => { console.error('스크립트 오류:', e); process.exit(1) })
