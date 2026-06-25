'use client'
import { db } from './supabase-browser'
import { useOwnerStore } from './owner-store'

// 사장님 인증 토큰 (zustand 스토어에서 직접 읽음 — 페이지 코드 변경 최소화)
function ownerToken(): string {
  const t = useOwnerStore.getState().owner?.token
  if (!t) throw new Error('로그인이 필요해요. 다시 로그인해주세요.')
  return t
}

// RPC 호출 + 에러 표면화
async function rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args)
  if (error) throw new Error(error.message || '요청에 실패했어요')
  return data as T
}

// ── Markets (읽기: 공개 SELECT) ──────────────────────────

export async function getMarkets(category?: string) {
  let query = db.from('markets').select('*')
  if (category && category !== '전체') query = query.eq('category', category)
  const { data: markets } = await query

  const { data: discounts } = await db
    .from('discounts')
    .select('market_id, discount_percent')
    .eq('is_active', true)

  return (markets || []).map((m) => {
    const md = (discounts || []).filter((d) => d.market_id === m.id)
    return {
      id: m.id, name: m.name, marketName: m.market_name, category: m.category,
      address: m.address, phone: m.phone, description: m.description,
      ownerId: m.owner_id, isOpen: m.is_open, rating: m.rating,
      orderCount: m.order_count, createdAt: m.created_at,
      hasDiscount: md.length > 0,
      maxDiscount: md.length > 0 ? Math.max(...md.map((d) => d.discount_percent)) : 0,
    }
  })
}

export async function getMarket(id: string) {
  const { data: m } = await db.from('markets').select('*').eq('id', id).single()
  if (!m) return null

  const { data: menuItems } = await db
    .from('menu_items').select('*').eq('market_id', id).eq('is_available', true)
  const { data: discounts } = await db
    .from('discounts').select('*').eq('market_id', id).eq('is_active', true)

  return {
    market: {
      id: m.id, name: m.name, marketName: m.market_name, category: m.category,
      address: m.address, phone: m.phone, description: m.description,
      ownerId: m.owner_id, isOpen: m.is_open, rating: m.rating,
      orderCount: m.order_count, createdAt: m.created_at,
    },
    menuItems: (menuItems || []).map((item) => {
      const d = (discounts || []).find((d) => d.menu_item_id === item.id) || null
      return {
        id: item.id, name: item.name, originalPrice: item.original_price,
        description: item.description, isAvailable: item.is_available,
        discount: d ? {
          id: d.id, discountPercent: d.discount_percent, discountedPrice: d.discounted_price,
          endTime: d.end_time, quantity: d.quantity, soldCount: d.sold_count,
        } : null,
      }
    }),
  }
}

// ── Markets (쓰기: 인증 RPC) ─────────────────────────────

export async function updateMarket(id: string, data: Record<string, unknown>) {
  await rpc('owner_update_market', {
    p_token: ownerToken(), p_market_id: id,
    p_name: data.name ?? null, p_market_name: data.marketName ?? null,
    p_category: data.category ?? null, p_address: data.address ?? null,
    p_phone: data.phone ?? null, p_description: data.description ?? null,
    p_is_open: data.isOpen ?? null,
  })
}

export async function createMarket(data: {
  name: string; marketName: string; category: string
  address: string; phone: string; description: string; ownerId: string
}) {
  return await rpc<string>('owner_create_market', {
    p_token: ownerToken(), p_name: data.name, p_market_name: data.marketName,
    p_category: data.category, p_address: data.address, p_phone: data.phone,
    p_description: data.description,
  })
}

// ── Menu Items ───────────────────────────────────────────

export async function getMenuItems(marketId: string) {
  const { data } = await db.from('menu_items').select('*').eq('market_id', marketId)
  return (data || []).map((item) => ({
    id: item.id, marketId: item.market_id, name: item.name,
    originalPrice: item.original_price, description: item.description,
    isAvailable: item.is_available, createdAt: item.created_at,
  }))
}

export async function addMenuItem(data: {
  marketId: string; name: string; originalPrice: number; description: string
}) {
  const id = await rpc<string>('owner_add_menu_item', {
    p_token: ownerToken(), p_market_id: data.marketId, p_name: data.name,
    p_original_price: data.originalPrice, p_description: data.description,
  })
  return { id }
}

export async function deleteMenuItem(id: string) {
  await rpc('owner_delete_menu_item', { p_token: ownerToken(), p_id: id })
}

// ── Discounts ────────────────────────────────────────────

export async function getDiscounts(marketId?: string) {
  let query = db.from('discounts').select('*, menu_items(*), markets(*)').eq('is_active', true)
  if (marketId) query = query.eq('market_id', marketId)
  const { data } = await query
  return (data || []).map((d) => ({
    id: d.id, menuItemId: d.menu_item_id, marketId: d.market_id,
    discountPercent: d.discount_percent, discountedPrice: d.discounted_price,
    endTime: d.end_time, quantity: d.quantity, soldCount: d.sold_count, isActive: d.is_active,
    menuItem: d.menu_items ? {
      id: d.menu_items.id, name: d.menu_items.name, originalPrice: d.menu_items.original_price,
    } : null,
    market: d.markets ? {
      id: d.markets.id, name: d.markets.name, marketName: d.markets.market_name,
    } : null,
  }))
}

export async function setDiscount(data: {
  menuItemId: string; marketId: string; discountPercent: number
  endTime: string; quantity: number
}) {
  await rpc('owner_set_discount', {
    p_token: ownerToken(), p_menu_item_id: data.menuItemId, p_market_id: data.marketId,
    p_discount_percent: data.discountPercent, p_end_time: data.endTime, p_quantity: data.quantity,
  })
}

export async function deleteDiscount(id: string) {
  await rpc('owner_delete_discount', { p_token: ownerToken(), p_id: id })
}

// ── Orders ───────────────────────────────────────────────

export async function createOrder(data: {
  marketId: string; items: unknown[]; totalPrice: number
  customerName: string; customerPhone: string
}) {
  const rows = await rpc<Array<{ id: string; ticket_number: string; status: string }>>('create_order', {
    p_market_id: data.marketId, p_items: data.items, p_total_price: data.totalPrice,
    p_customer_name: data.customerName, p_customer_phone: data.customerPhone,
  })
  const r = Array.isArray(rows) ? rows[0] : rows
  return r ? { id: r.id, ticketNumber: r.ticket_number, status: r.status } : null
}

export async function getOrder(id: string) {
  const rows = await rpc<Record<string, unknown>[]>('get_order', { p_id: id })
  const o = Array.isArray(rows) ? rows[0] : rows
  return o ? toOrderCamel(o) : null
}

export async function updateOrderStatus(id: string, status: string) {
  await rpc('owner_update_order_status', { p_token: ownerToken(), p_order_id: id, p_status: status })
}

export async function getOrdersByMarket(_marketId: string) {
  const rows = await rpc<Record<string, unknown>[]>('owner_get_orders', { p_token: ownerToken() })
  return (rows || []).map(toOrderCamel)
}

function toOrderCamel(o: Record<string, unknown>) {
  return {
    id: o.id as string, ticketNumber: o.ticket_number as string,
    marketId: o.market_id as string, marketName: o.market_name as string,
    items: o.items as unknown[], totalPrice: o.total_price as number,
    customerName: o.customer_name as string, customerPhone: o.customer_phone as string,
    status: o.status as string, createdAt: o.created_at as string,
  }
}

// ── Owners (로그인/가입 RPC) ─────────────────────────────

export async function loginOwner(phone: string, pin: string) {
  const { data, error } = await db.rpc('login_owner', { p_phone: phone, p_pin: pin })
  const owner = Array.isArray(data) ? data[0] : data
  if (error || !owner) throw new Error('전화번호 또는 PIN이 틀렸습니다')
  return { id: owner.id, name: owner.name, phone: owner.phone, marketId: owner.market_id ?? undefined, token: owner.token }
}

export async function registerOwner(name: string, phone: string, pin: string) {
  const { data, error } = await db.rpc('register_owner', { p_name: name, p_phone: phone, p_pin: pin })
  if (error) throw new Error(error.message || '가입 실패')
  const owner = Array.isArray(data) ? data[0] : data
  if (!owner) throw new Error('가입 실패')
  return { id: owner.id, name: owner.name, phone: owner.phone, marketId: owner.market_id ?? undefined, token: owner.token }
}

// ── Owner Applications (입점 신청) ────────────────────────

export async function submitOwnerApplication(data: {
  shopName: string; contact: string; tossUserKey?: string
}) {
  const { error } = await db.from('owner_applications').insert({
    shop_name: data.shopName,
    contact: data.contact,
    toss_user_key: data.tossUserKey ?? null,
    status: 'pending',
  })
  if (error) throw new Error(error.message || '신청에 실패했어요')
}

// ── Search (인젝션 방지 RPC) ─────────────────────────────

export async function search(q: string) {
  if (!q.trim()) return { markets: [], menuItems: [] }

  const [marketRows, menuRows] = await Promise.all([
    rpc<Record<string, unknown>[]>('search_markets', { p_q: q }),
    rpc<Record<string, unknown>[]>('search_menu_items', { p_q: q }),
  ])

  const markets = (marketRows || []).map((m) => ({
    id: m.id as string, name: m.name as string, marketName: m.market_name as string,
    category: m.category as string, rating: m.rating as number,
  }))

  // 메뉴는 가게/할인 정보를 공개 읽기로 조합
  const menuItems = menuRows || []
  const marketIds = [...new Set(menuItems.map((i) => i.market_id as string))]
  const menuIds = menuItems.map((i) => i.id as string)
  const [{ data: mkts }, { data: discs }] = await Promise.all([
    marketIds.length ? db.from('markets').select('id, name, market_name').in('id', marketIds) : Promise.resolve({ data: [] }),
    menuIds.length ? db.from('discounts').select('*').in('menu_item_id', menuIds).eq('is_active', true) : Promise.resolve({ data: [] }),
  ])
  const marketById = new Map((mkts || []).map((m) => [m.id, m]))
  const discByMenu = new Map((discs || []).map((d) => [d.menu_item_id, d]))

  const menuItemsOut = menuItems.map((item) => {
    const mk = marketById.get(item.market_id as string)
    const disc = discByMenu.get(item.id as string)
    return {
      id: item.id as string, name: item.name as string,
      originalPrice: item.original_price as number, description: item.description as string,
      market: mk ? { id: mk.id, name: mk.name, marketName: mk.market_name } : null,
      discount: disc ? { discountPercent: disc.discount_percent, discountedPrice: disc.discounted_price } : null,
    }
  })

  return { markets, menuItems: menuItemsOut }
}
