import { NextResponse } from 'next/server'
import { getDB, updateDB } from '@/lib/db'
import { generateId } from '@/lib/utils'
import { Discount } from '@/lib/types'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const marketId = searchParams.get('marketId')
  const db = getDB()
  let discounts = db.discounts.filter((d) => d.isActive)
  if (marketId) discounts = discounts.filter((d) => d.marketId === marketId)

  const enriched = discounts.map((d) => {
    const item = db.menuItems.find((mi) => mi.id === d.menuItemId)
    const market = db.markets.find((m) => m.id === d.marketId)
    return { ...d, menuItem: item, market }
  })
  return NextResponse.json(enriched)
}

export async function POST(request: Request) {
  const body = await request.json()
  const db = getDB()
  const menuItem = db.menuItems.find((mi) => mi.id === body.menuItemId)
  if (!menuItem) return NextResponse.json({ error: 'Menu item not found' }, { status: 404 })

  const discountPercent = Number(body.discountPercent)
  const discountedPrice = Math.round(menuItem.originalPrice * (1 - discountPercent / 100))

  updateDB((db) => {
    db.discounts = db.discounts.filter((d) => d.menuItemId !== body.menuItemId)
    const discount: Discount = {
      id: generateId(),
      menuItemId: body.menuItemId,
      marketId: body.marketId,
      discountPercent,
      discountedPrice,
      endTime: body.endTime,
      quantity: Number(body.quantity),
      soldCount: 0,
      isActive: true,
    }
    db.discounts.push(discount)
    return db
  })
  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  updateDB((db) => {
    db.discounts = db.discounts.filter((d) => d.id !== id)
    return db
  })
  return NextResponse.json({ success: true })
}
