import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { data, error } = await supabase.from('orders').select('*').eq('id', id).single()
  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(toCamel(data))
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { status } = await request.json()
  const { error } = await supabase.from('orders').update({ status }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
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
