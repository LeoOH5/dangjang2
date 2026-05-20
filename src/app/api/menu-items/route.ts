import { NextResponse } from 'next/server'
import { getDB, updateDB } from '@/lib/db'
import { generateId } from '@/lib/utils'
import { MenuItem } from '@/lib/types'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const marketId = searchParams.get('marketId')
  const db = getDB()
  const items = marketId
    ? db.menuItems.filter((mi) => mi.marketId === marketId)
    : db.menuItems
  return NextResponse.json(items)
}

export async function POST(request: Request) {
  const body = await request.json()
  let created: MenuItem | null = null
  updateDB((db) => {
    const item: MenuItem = {
      id: generateId(),
      marketId: body.marketId,
      name: body.name,
      originalPrice: Number(body.originalPrice),
      description: body.description || '',
      isAvailable: true,
      createdAt: new Date().toISOString(),
    }
    created = item
    db.menuItems.push(item)
    return db
  })
  return NextResponse.json({ success: true, item: created })
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  updateDB((db) => {
    db.menuItems = db.menuItems.filter((mi) => mi.id !== id)
    db.discounts = db.discounts.filter((d) => d.menuItemId !== id)
    return db
  })
  return NextResponse.json({ success: true })
}
