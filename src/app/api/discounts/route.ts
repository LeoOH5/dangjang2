import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateId } from '@/lib/utils'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const marketId = searchParams.get('marketId')

  let query = supabase
    .from('discounts')
    .select('*, menu_items(*), markets(*)')
    .eq('is_active', true)

  if (marketId) query = query.eq('market_id', marketId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const enriched = (data || []).map((d) => ({
    id: d.id,
    menuItemId: d.menu_item_id,
    marketId: d.market_id,
    discountPercent: d.discount_percent,
    discountedPrice: d.discounted_price,
    endTime: d.end_time,
    quantity: d.quantity,
    soldCount: d.sold_count,
    isActive: d.is_active,
    menuItem: d.menu_items ? {
      id: d.menu_items.id,
      name: d.menu_items.name,
      originalPrice: d.menu_items.original_price,
    } : null,
    market: d.markets ? {
      id: d.markets.id,
      name: d.markets.name,
      marketName: d.markets.market_name,
    } : null,
  }))

  return NextResponse.json(enriched)
}

export async function POST(request: Request) {
  const body = await request.json()

  const { data: menuItem } = await supabase
    .from('menu_items')
    .select('original_price')
    .eq('id', body.menuItemId)
    .single()

  if (!menuItem) return NextResponse.json({ error: 'Menu item not found' }, { status: 404 })

  const discountPercent = Number(body.discountPercent)
  const discountedPrice = Math.round(menuItem.original_price * (1 - discountPercent / 100))

  await supabase.from('discounts').delete().eq('menu_item_id', body.menuItemId)

  const { error } = await supabase.from('discounts').insert({
    id: generateId(),
    menu_item_id: body.menuItemId,
    market_id: body.marketId,
    discount_percent: discountPercent,
    discounted_price: discountedPrice,
    end_time: body.endTime,
    quantity: Number(body.quantity),
    sold_count: 0,
    is_active: true,
  })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  await supabase.from('discounts').delete().eq('id', id)
  return NextResponse.json({ success: true })
}
