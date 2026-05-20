import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateId } from '@/lib/utils'

export async function POST(request: Request) {
  const { phone, pin } = await request.json()
  const { data, error } = await supabase
    .from('owners')
    .select('*')
    .eq('phone', phone)
    .eq('pin', pin)
    .single()

  if (error || !data) return NextResponse.json({ error: '전화번호 또는 PIN이 틀렸습니다' }, { status: 401 })
  return NextResponse.json({ owner: toCamel(data) })
}

export async function PUT(request: Request) {
  const body = await request.json()

  const { data: existing } = await supabase
    .from('owners')
    .select('id')
    .eq('phone', body.phone)
    .single()

  if (existing) return NextResponse.json({ error: '이미 등록된 전화번호입니다' }, { status: 400 })

  const { data, error } = await supabase.from('owners').insert({
    id: generateId(),
    name: body.name,
    phone: body.phone,
    pin: body.pin,
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ owner: toCamel(data) })
}

function toCamel(o: Record<string, unknown>) {
  return {
    id: o.id,
    name: o.name,
    phone: o.phone,
    pin: o.pin,
    marketId: o.market_id,
  }
}
