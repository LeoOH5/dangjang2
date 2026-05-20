import { NextResponse } from 'next/server'
import { getDB, updateDB } from '@/lib/db'
import { generateId } from '@/lib/utils'
import { Owner } from '@/lib/types'

export async function POST(request: Request) {
  const { phone, pin } = await request.json()
  const db = getDB()
  const owner = db.owners.find((o) => o.phone === phone && o.pin === pin)
  if (!owner) return NextResponse.json({ error: '전화번호 또는 PIN이 틀렸습니다' }, { status: 401 })
  return NextResponse.json({ owner })
}

export async function PUT(request: Request) {
  const body = await request.json()
  let created: Owner | null = null
  updateDB((db) => {
    const existing = db.owners.find((o) => o.phone === body.phone)
    if (existing) return db
    const owner: Owner = {
      id: generateId(),
      name: body.name,
      phone: body.phone,
      pin: body.pin,
    }
    created = owner
    db.owners.push(owner)
    return db
  })
  if (!created) return NextResponse.json({ error: '이미 등록된 전화번호입니다' }, { status: 400 })
  return NextResponse.json({ owner: created })
}
