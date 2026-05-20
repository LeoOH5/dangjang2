import { NextResponse } from 'next/server'
import { getDB, updateDB } from '@/lib/db'
import { generateId } from '@/lib/utils'
import { Market } from '@/lib/types'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const db = getDB()
  let markets = db.markets
  if (category && category !== '전체') {
    markets = markets.filter((m) => m.category === category)
  }
  const marketsWithDiscounts = markets.map((market) => {
    const discounts = db.discounts.filter((d) => d.marketId === market.id && d.isActive)
    const hasDiscount = discounts.length > 0
    const maxDiscount = hasDiscount ? Math.max(...discounts.map((d) => d.discountPercent)) : 0
    return { ...market, hasDiscount, maxDiscount }
  })
  return NextResponse.json(marketsWithDiscounts)
}

export async function POST(request: Request) {
  const body = await request.json()
  const db = updateDB((db) => {
    const market: Market = {
      id: generateId(),
      name: body.name,
      marketName: body.marketName,
      category: body.category,
      address: body.address,
      phone: body.phone,
      description: body.description || '',
      ownerId: body.ownerId,
      isOpen: true,
      rating: 0,
      orderCount: 0,
      createdAt: new Date().toISOString(),
    }
    db.markets.push(market)
    db.owners = db.owners.map((o) =>
      o.id === body.ownerId ? { ...o, marketId: market.id } : o
    )
    return db
  })
  return NextResponse.json({ success: true })
}
