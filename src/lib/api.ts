'use client'
import { db } from './supabase-browser'
import { generateId, generateTicketNumber } from './utils'

// ── Markets ──────────────────────────────────────────────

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

export async function updateMarket(id: string, data: Record<string, unknown>) {
  const updates: Record<string, unknown> = {}
  if (data.name !== undefined) updates.name = data.name
  if (data.marketName !== undefined) updates.market_name = data.marketName
  if (data.category !== undefined) updates.category = data.category
  if (data.address !== undefined) updates.address = data.address
  if (data.phone !== undefined) updates.phone = data.phone
  if (data.description !== undefined) updates.description = data.description
  if (data.isOpen !== undefined) updates.is_open = data.isOpen
  await db.from('markets').update(updates).eq('id', id)
}

export async function createMarket(data: {
  name: string; marketName: string; category: string
  address: string; phone: string; description: string; ownerId: string
}) {
  const id = generateId()
  await db.from('markets').insert({
    id, name: data.name, market_name: data.marketName, category: data.category,
    address: data.address, phone: data.phone, description: data.description,
    owner_id: data.ownerId, is_open: true, rating: 0, order_count: 0,
  })
  await db.from('owners').update({ market_id: id }).eq('id', data.ownerId)
  return id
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
  const { data: item } = await db.from('menu_items').insert({
    id: generateId(), market_id: data.marketId, name: data.name,
    original_price: data.originalPrice, description: data.description, is_available: true,
  }).select().single()
  return item
}

export async function deleteMenuItem(id: string) {
  await db.from('discounts').delete().eq('menu_item_id', id)
  await db.from('menu_items').delete().eq('id', id)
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
  const { data: menuItem } = await db
    .from('menu_items').select('original_price').eq('id', data.menuItemId).single()
  if (!menuItem) throw new Error('Menu item not found')
  const discountedPrice = Math.round(menuItem.original_price * (1 - data.discountPercent / 100))
  await db.from('discounts').delete().eq('menu_item_id', data.menuItemId)
  await db.from('discounts').insert({
    id: generateId(), menu_item_id: data.menuItemId, market_id: data.marketId,
    discount_percent: data.discountPercent, discounted_price: discountedPrice,
    end_time: data.endTime, quantity: data.quantity, sold_count: 0, is_active: true,
  })
}

export async function deleteDiscount(id: string) {
  await db.from('discounts').delete().eq('id', id)
}

// ── Orders ───────────────────────────────────────────────

export async function createOrder(data: {
  marketId: string; items: unknown[]; totalPrice: number
  customerName: string; customerPhone: string
}) {
  const { data: market } = await db
    .from('markets').select('name').eq('id', data.marketId).single()
  const { data: order } = await db.from('orders').insert({
    id: generateId(), ticket_number: generateTicketNumber(),
    market_id: data.marketId, market_name: market?.name || '',
    items: data.items, total_price: data.totalPrice,
    customer_name: data.customerName, customer_phone: data.customerPhone, status: 'pending',
  }).select().single()
  await db.from('markets')
    .update({ order_count: (await db.from('markets').select('order_count').eq('id', data.marketId).single()).data?.order_count + 1 })
    .eq('id', data.marketId)
  return order ? toOrderCamel(order) : null
}

export async function getOrder(id: string) {
  const { data } = await db.from('orders').select('*').eq('id', id).single()
  return data ? toOrderCamel(data) : null
}

export async function updateOrderStatus(id: string, status: string) {
  await db.from('orders').update({ status }).eq('id', id)
}

export async function getOrdersByMarket(marketId: string) {
  const { data } = await db.from('orders').select('*')
    .eq('market_id', marketId).order('created_at', { ascending: false })
  return (data || []).map(toOrderCamel)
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

// ── Owners ───────────────────────────────────────────────

export async function loginOwner(phone: string, pin: string) {
  // owners 테이블을 직접 노출하지 않도록 SECURITY DEFINER RPC로 검증 (PIN 해시 비교)
  const { data, error } = await db.rpc('login_owner', { p_phone: phone, p_pin: pin })
  const owner = Array.isArray(data) ? data[0] : data
  if (error || !owner) throw new Error('전화번호 또는 PIN이 틀렸습니다')
  return { id: owner.id, name: owner.name, phone: owner.phone, marketId: owner.market_id ?? undefined }
}

export async function registerOwner(name: string, phone: string, pin: string) {
  const { data, error } = await db.rpc('register_owner', { p_name: name, p_phone: phone, p_pin: pin })
  if (error) throw new Error(error.message || '가입 실패')
  const owner = Array.isArray(data) ? data[0] : data
  if (!owner) throw new Error('가입 실패')
  return { id: owner.id, name: owner.name, phone: owner.phone, marketId: owner.market_id ?? undefined }
}

// ── Search ───────────────────────────────────────────────

export async function search(q: string) {
  if (!q.trim()) return { markets: [], menuItems: [] }
  const [marketsRes, menuRes] = await Promise.all([
    db.from('markets').select('*').or(`name.ilike.%${q}%,market_name.ilike.%${q}%,category.ilike.%${q}%`),
    db.from('menu_items').select('*, markets(*), discounts(*)').or(`name.ilike.%${q}%,description.ilike.%${q}%`).eq('is_available', true),
  ])
  const markets = (marketsRes.data || []).map((m) => ({
    id: m.id, name: m.name, marketName: m.market_name, category: m.category, rating: m.rating,
  }))
  const menuItems = (menuRes.data || []).map((item) => {
    const disc = Array.isArray(item.discounts)
      ? item.discounts.find((d: Record<string, unknown>) => d.is_active) || null : null
    return {
      id: item.id, name: item.name, originalPrice: item.original_price, description: item.description,
      market: item.markets ? { id: item.markets.id, name: item.markets.name, marketName: item.markets.market_name } : null,
      discount: disc ? { discountPercent: disc.discount_percent, discountedPrice: disc.discounted_price } : null,
    }
  })
  return { markets, menuItems }
}
