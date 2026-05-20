'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Search, Bell, ChevronRight, Flame, Clock } from 'lucide-react'
import { MarketCard } from '@/components/market-card'
import { DiscountBadge } from '@/components/discount-badge'
import { formatPrice, getTimeRemaining, isUrgent } from '@/lib/utils'

const CATEGORIES = ['전체', '반찬', '과일', '분식', '채소', '수산', '떡', '육류', '기타']

interface EnrichedDiscount {
  id: string
  discountPercent: number
  discountedPrice: number
  endTime: string
  quantity: number
  soldCount: number
  menuItem: { id: string; name: string; originalPrice: number }
  market: { id: string; name: string; marketName: string }
}

interface MarketWithDiscount {
  id: string
  name: string
  marketName: string
  category: string
  address: string
  rating: number
  orderCount: number
  isOpen: boolean
  hasDiscount: boolean
  maxDiscount: number
}

export default function HomePage() {
  const [category, setCategory] = useState('전체')
  const [markets, setMarkets] = useState<MarketWithDiscount[]>([])
  const [hotDiscounts, setHotDiscounts] = useState<EnrichedDiscount[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [category])

  async function fetchData() {
    setLoading(true)
    const [marketsRes, discountsRes] = await Promise.all([
      fetch(`/api/markets?category=${category}`),
      fetch('/api/discounts'),
    ])
    const marketsData = await marketsRes.json()
    const discountsData = await discountsRes.json()
    setMarkets(marketsData)
    setHotDiscounts(
      discountsData
        .sort((a: EnrichedDiscount, b: EnrichedDiscount) => b.discountPercent - a.discountPercent)
        .slice(0, 6)
    )
    setLoading(false)
  }

  const rankingMarkets = [...markets].sort((a, b) => b.orderCount - a.orderCount).slice(0, 5)

  return (
    <div className="pb-nav bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white px-4 pt-12 pb-4 sticky top-0 z-40 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-black text-orange-500">당장토스</span>
              <span className="text-xs bg-orange-500 text-white px-1.5 py-0.5 rounded-full font-bold">마감할인</span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">전통시장 마감할인 음식을 지금 바로</p>
          </div>
          <button className="relative p-2">
            <Bell size={22} className="text-gray-600" />
          </button>
        </div>
        <Link href="/search" className="flex items-center gap-2 bg-gray-100 rounded-xl px-4 py-2.5">
          <Search size={16} className="text-gray-400" />
          <span className="text-gray-400 text-sm">음식, 가게, 시장 검색</span>
        </Link>
      </div>

      {/* Category tabs */}
      <div className="bg-white border-b border-gray-100">
        <div className="flex overflow-x-auto gap-2 px-4 py-3" style={{ scrollbarWidth: 'none' }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                category === cat
                  ? 'bg-orange-500 text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-6">
        {/* Hot Discounts */}
        {hotDiscounts.length > 0 && (
          <section>
            <div className="flex items-center gap-1.5 mb-3">
              <Flame size={18} className="text-orange-500" />
              <h2 className="font-bold text-gray-900">지금 가장 핫한 할인</h2>
            </div>
            <div className="space-y-2">
              {hotDiscounts.map((d) => {
                const urgent = isUrgent(d.endTime)
                const remaining = d.quantity - d.soldCount
                return (
                  <Link key={d.id} href={`/market/${d.market?.id}`}>
                    <div className={`bg-white rounded-2xl p-4 flex items-center gap-3 border ${urgent ? 'border-red-200' : 'border-gray-100'} active:scale-[0.98] transition-transform`}>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-sm truncate">{d.menuItem?.name}</p>
                        <p className="text-xs text-gray-400 truncate">{d.market?.name} · {d.market?.marketName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-gray-400 line-through">{formatPrice(d.menuItem?.originalPrice)}</span>
                          <span className="text-sm font-bold text-orange-500">{formatPrice(d.discountedPrice)}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <DiscountBadge percent={d.discountPercent} size="sm" urgent={urgent} />
                        <div className="flex items-center gap-1">
                          <Clock size={11} className={urgent ? 'text-red-400' : 'text-gray-400'} />
                          <span className={`text-xs ${urgent ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
                            {getTimeRemaining(d.endTime)}
                          </span>
                        </div>
                        <span className="text-[11px] text-gray-400">{remaining}개 남음</span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {/* Ranking */}
        {rankingMarkets.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <span className="text-lg">🏆</span>
                <h2 className="font-bold text-gray-900">실시간 인기 가게</h2>
              </div>
              <Link href="/search" className="flex items-center gap-0.5 text-orange-500 text-xs font-medium">
                전체보기 <ChevronRight size={14} />
              </Link>
            </div>
            <div className="space-y-2">
              {rankingMarkets.map((market, idx) => (
                <Link key={market.id} href={`/market/${market.id}`}>
                  <div className="bg-white rounded-2xl p-4 flex items-center gap-3 border border-gray-100 active:scale-[0.98] transition-transform">
                    <span
                      className={`text-lg font-black w-7 text-center ${
                        idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-gray-400' : idx === 2 ? 'text-amber-600' : 'text-gray-300'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{market.name}</p>
                      <p className="text-xs text-gray-400">{market.marketName} · {market.category}</p>
                    </div>
                    {market.hasDiscount && <DiscountBadge percent={market.maxDiscount} size="sm" />}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* All Markets */}
        <section>
          <h2 className="font-bold text-gray-900 mb-3">
            {category === '전체' ? '전체 가게' : `${category} 가게`}
          </h2>
          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-52 bg-gray-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : markets.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-4xl mb-2">🛒</p>
              <p>아직 등록된 가게가 없어요</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {markets.map((market) => (
                <MarketCard key={market.id} {...market} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
