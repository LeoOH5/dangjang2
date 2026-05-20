import { NextResponse } from 'next/server'
import { getDB } from '@/lib/db'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.toLowerCase() || ''
  if (!q) return NextResponse.json({ markets: [], menuItems: [] })

  const db = getDB()

  const markets = db.markets.filter(
    (m) =>
      m.name.toLowerCase().includes(q) ||
      m.marketName.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q)
  )

  const menuItems = db.menuItems
    .filter((mi) => mi.name.toLowerCase().includes(q) || mi.description.toLowerCase().includes(q))
    .map((mi) => {
      const market = db.markets.find((m) => m.id === mi.marketId)
      const discount = db.discounts.find((d) => d.menuItemId === mi.id && d.isActive)
      return { ...mi, market, discount }
    })

  return NextResponse.json({ markets, menuItems })
}
