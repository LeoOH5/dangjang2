import { NextResponse } from 'next/server'
import { getDB, updateDB } from '@/lib/db'
import { generateId, generateTicketNumber } from '@/lib/utils'
import { Order } from '@/lib/types'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const marketId = searchParams.get('marketId')
  const db = getDB()
  const orders = marketId
    ? db.orders.filter((o) => o.marketId === marketId)
    : db.orders
  return NextResponse.json(orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
}

export async function POST(request: Request) {
  const body = await request.json()
  let created: Order | null = null

  updateDB((db) => {
    const market = db.markets.find((m) => m.id === body.marketId)
    const order: Order = {
      id: generateId(),
      ticketNumber: generateTicketNumber(),
      marketId: body.marketId,
      marketName: market?.name || '',
      items: body.items,
      totalPrice: body.totalPrice,
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
    created = order
    db.orders.push(order)
    db.markets = db.markets.map((m) =>
      m.id === body.marketId ? { ...m, orderCount: m.orderCount + 1 } : m
    )
    body.items.forEach((item: { menuItemId: string; quantity: number }) => {
      db.discounts = db.discounts.map((d) =>
        d.menuItemId === item.menuItemId
          ? { ...d, soldCount: d.soldCount + item.quantity }
          : d
      )
    })
    return db
  })
  return NextResponse.json({ success: true, order: created })
}
