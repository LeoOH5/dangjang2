import { NextResponse } from 'next/server'
import { getDB, updateDB } from '@/lib/db'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = getDB()
  const order = db.orders.find((o) => o.id === id)
  if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(order)
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { status } = await request.json()
  updateDB((db) => {
    db.orders = db.orders.map((o) => (o.id === id ? { ...o, status } : o))
    return db
  })
  return NextResponse.json({ success: true })
}
