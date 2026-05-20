import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim() || ''
  if (!q) return NextResponse.json({ markets: [], menuItems: [] })

  const [marketsRes, menuRes] = await Promise.all([
    supabase
      .from('markets')
      .select('*')
      .or(`name.ilike.%${q}%,market_name.ilike.%${q}%,category.ilike.%${q}%`),
    supabase
      .from('menu_items')
      .select('*, markets(*), discounts(*)')
      .or(`name.ilike.%${q}%,description.ilike.%${q}%`)
      .eq('is_available', true),
  ])

  const markets = (marketsRes.data || []).map((m) => ({
    id: m.id, name: m.name, marketName: m.market_name,
    category: m.category, rating: m.rating,
  }))

  const menuItems = (menuRes.data || []).map((item) => {
    const discount = Array.isArray(item.discounts)
      ? item.discounts.find((d: Record<string, unknown>) => d.is_active) || null
      : null
    return {
      id: item.id,
      name: item.name,
      originalPrice: item.original_price,
      description: item.description,
      market: item.markets ? {
        id: item.markets.id,
        name: item.markets.name,
        marketName: item.markets.market_name,
      } : null,
      discount: discount ? {
        discountPercent: discount.discount_percent,
        discountedPrice: discount.discounted_price,
      } : null,
    }
  })

  return NextResponse.json({ markets, menuItems })
}
