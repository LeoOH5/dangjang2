import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateId, generateTicketNumber } from '@/lib/utils'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const marketId = searchParams.get('marketId')

  let query = supabase.from('orders').select('*').order('created_at', { ascending: false })
  if (marketId) query = query.eq('market_id', marketId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json((data || []).map(toCamel))
}

export async function POST(request: Request) {
  const body = await request.json()

  const { data: market } = await supabase
    .from('markets')
    .select('name')
    .eq('id', body.marketId)
    .single()

  const orderId = generateId()
  const { data, error } = await supabase.from('orders').insert({
    id: orderId,
    ticket_number: generateTicketNumber(),
    market_id: body.marketId,
    market_name: market?.name || '',
    items: body.items,
    total_price: body.totalPrice,
    customer_name: body.customerName,
    customer_phone: body.customerPhone,
    status: 'pending',
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await supabase.rpc('increment_order_count', { market_id: body.marketId })

  return NextResponse.json({ success: true, order: toCamel(data) })
}

function toCamel(o: Record<string, unknown>) {
  return {
    id: o.id,
    ticketNumber: o.ticket_number,
    marketId: o.market_id,
    marketName: o.market_name,
    items: o.items,
    totalPrice: o.total_price,
    customerName: o.customer_name,
    customerPhone: o.customer_phone,
    status: o.status,
    createdAt: o.created_at,
  }
}
