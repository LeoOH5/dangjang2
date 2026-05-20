import { NextResponse } from 'next/server'
import { getDB, updateDB } from '@/lib/db'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = getDB()
  const market = db.markets.find((m) => m.id === id)
  if (!market) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const menuItems = db.menuItems.filter((mi) => mi.marketId === id && mi.isAvailable)
  const menuWithDiscounts = menuItems.map((item) => {
    const discount = db.discounts.find((d) => d.menuItemId === item.id && d.isActive)
    return { ...item, discount: discount || null }
  })

  return NextResponse.json({ market, menuItems: menuWithDiscounts })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()
  updateDB((db) => {
    db.markets = db.markets.map((m) => (m.id === id ? { ...m, ...body } : m))
    return db
  })
  return NextResponse.json({ success: true })
}
