import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateId } from '@/lib/utils'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')

  let query = supabase.from('markets').select('*')
  if (category && category !== '전체') {
    query = query.eq('category', category)
  }

  const { data: markets, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data: discounts } = await supabase
    .from('discounts')
    .select('market_id, discount_percent')
    .eq('is_active', true)

  const marketsWithDiscounts = (markets || []).map((m) => {
    const md = (discounts || []).filter((d) => d.market_id === m.id)
    const maxDiscount = md.length > 0 ? Math.max(...md.map((d) => d.discount_percent)) : 0
    return { ...m, hasDiscount: md.length > 0, maxDiscount }
  })

  return NextResponse.json(marketsWithDiscounts)
}

export async function POST(request: Request) {
  const body = await request.json()
  const { error } = await supabase.from('markets').insert({
    id: generateId(),
    name: body.name,
    market_name: body.marketName,
    category: body.category,
    address: body.address,
    phone: body.phone,
    description: body.description || '',
    owner_id: body.ownerId,
    is_open: true,
    rating: 0,
    order_count: 0,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data: market } = await supabase
    .from('markets')
    .select('id')
    .eq('owner_id', body.ownerId)
    .single()

  if (market) {
    await supabase.from('owners').update({ market_id: market.id }).eq('id', body.ownerId)
  }

  return NextResponse.json({ success: true, marketId: market?.id })
}
