import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const { data: market, error } = await supabase.from('markets').select('*').eq('id', id).single()
  if (error || !market) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data: menuItems } = await supabase
    .from('menu_items')
    .select('*')
    .eq('market_id', id)
    .eq('is_available', true)

  const { data: discounts } = await supabase
    .from('discounts')
    .select('*')
    .eq('market_id', id)
    .eq('is_active', true)

  const menuWithDiscounts = (menuItems || []).map((item) => {
    const discount = (discounts || []).find((d) => d.menu_item_id === item.id) || null
    return { ...item, discount }
  })

  return NextResponse.json({ market: toCamel(market), menuItems: menuWithDiscounts.map(toCamelMenu) })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()

  const updates: Record<string, unknown> = {}
  if (body.name !== undefined) updates.name = body.name
  if (body.marketName !== undefined) updates.market_name = body.marketName
  if (body.category !== undefined) updates.category = body.category
  if (body.address !== undefined) updates.address = body.address
  if (body.phone !== undefined) updates.phone = body.phone
  if (body.description !== undefined) updates.description = body.description
  if (body.isOpen !== undefined) updates.is_open = body.isOpen

  const { error } = await supabase.from('markets').update(updates).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}

function toCamel(m: Record<string, unknown>) {
  return {
    id: m.id, name: m.name, marketName: m.market_name, category: m.category,
    address: m.address, phone: m.phone, description: m.description,
    ownerId: m.owner_id, isOpen: m.is_open, rating: m.rating,
    orderCount: m.order_count, createdAt: m.created_at,
  }
}

function toCamelMenu(item: Record<string, unknown>) {
  const discount = item.discount as Record<string, unknown> | null
  return {
    id: item.id, name: item.name, originalPrice: item.original_price,
    description: item.description, isAvailable: item.is_available,
    discount: discount ? {
      id: discount.id, discountPercent: discount.discount_percent,
      discountedPrice: discount.discounted_price, endTime: discount.end_time,
      quantity: discount.quantity, soldCount: discount.sold_count,
    } : null,
  }
}
