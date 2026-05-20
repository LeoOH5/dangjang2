import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateId } from '@/lib/utils'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const marketId = searchParams.get('marketId')

  let query = supabase.from('menu_items').select('*')
  if (marketId) query = query.eq('market_id', marketId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data || [])
}

export async function POST(request: Request) {
  const body = await request.json()
  const { data, error } = await supabase.from('menu_items').insert({
    id: generateId(),
    market_id: body.marketId,
    name: body.name,
    original_price: Number(body.originalPrice),
    description: body.description || '',
    is_available: true,
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, item: data })
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  await supabase.from('discounts').delete().eq('menu_item_id', id)
  await supabase.from('menu_items').delete().eq('id', id)
  return NextResponse.json({ success: true })
}
