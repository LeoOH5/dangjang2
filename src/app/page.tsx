'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Search, ChevronRight, Flame, Clock } from 'lucide-react'
import { DiscountBadge } from '@/components/discount-badge'
import { formatPrice, getTimeRemaining, isUrgent } from '@/lib/utils'
import { getMarkets, getDiscounts } from '@/lib/api'

const CATEGORIES = ['전체', '반찬', '과일', '분식', '채소', '수산', '떡', '육류', '기타']

export default function HomePage() {
  const [category, setCategory] = useState('전체')
  const [markets, setMarkets] = useState<Awaited<ReturnType<typeof getMarkets>>>([])
  const [hotDiscounts, setHotDiscounts] = useState<Awaited<ReturnType<typeof getDiscounts>>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => { fetchData() }, [category])

  async function fetchData() {
    setLoading(true)
    setError(false)
    try {
      const [m, d] = await Promise.all([getMarkets(category), getDiscounts()])
      setMarkets(m)
      setHotDiscounts(d.sort((a, b) => b.discountPercent - a.discountPercent).slice(0, 6))
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  const rankingMarkets = [...markets].sort((a, b) => b.orderCount - a.orderCount).slice(0, 5)

  return (
    <div className="pb-nav bg-gray-50 min-h-screen">
      <div className="bg-white px-4 pt-safe-top pb-4 sticky top-0 z-40 border-b border-gray-100">
        <div className="mb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="당장" className="h-16 w-auto rounded-2xl" />
        </div>
        <Link href="/search" className="flex items-center gap-3 bg-gray-100 rounded-2xl px-4 py-4" aria-label="검색하기">
          <Search size={22} className="text-gray-600" />
          <span className="text-gray-600 text-base">음식, 가게, 시장 검색</span>
        </Link>
      </div>

      <div className="bg-white border-b border-gray-100">
        <div className="flex flex-wrap gap-2 px-4 py-3">
          {CATEGORIES.map((cat) => (
            <button key={cat} onClick={() => setCategory(cat)}
              className={`px-5 py-2.5 rounded-full text-base font-semibold transition-colors ${category === cat ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-700'}`}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-6">
        {error && !loading && (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">😢</p>
            <p className="font-medium text-gray-600">정보를 불러오지 못했어요</p>
            <p className="text-sm text-gray-600 mt-1">잠시 후 다시 시도해주세요</p>
            <button
              onClick={fetchData}
              className="mt-5 bg-orange-500 text-white px-6 py-3 rounded-2xl font-bold active:scale-[0.98] transition-transform"
            >
              다시 시도
            </button>
          </div>
        )}
        {!error && hotDiscounts.length > 0 && (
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
                  <Link key={d.id} href={`/market?id=${d.market?.id}`}>
                    <div className={`bg-white rounded-2xl p-4 flex items-center gap-3 border ${urgent ? 'border-red-200' : 'border-gray-100'} active:scale-[0.98] transition-transform`}>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-sm truncate">{d.menuItem?.name}</p>
                        <p className="text-xs text-gray-600 truncate">{d.market?.name} · {d.market?.marketName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-gray-600 line-through">{formatPrice(d.menuItem?.originalPrice ?? 0)}</span>
                          <span className="text-sm font-bold text-orange-500">{formatPrice(d.discountedPrice)}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <DiscountBadge percent={d.discountPercent} size="sm" urgent={urgent} />
                        <div className="flex items-center gap-1">
                          <Clock size={11} className={urgent ? 'text-red-400' : 'text-gray-600'} />
                          <span className={`text-xs ${urgent ? 'text-red-500 font-semibold' : 'text-gray-600'}`}>{getTimeRemaining(d.endTime)}</span>
                        </div>
                        <span className="text-sm text-gray-600">{remaining}개 남음</span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {!error && rankingMarkets.length > 0 && (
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
                <Link key={market.id} href={`/market?id=${market.id}`}>
                  <div className="bg-white rounded-2xl p-4 flex items-center gap-3 border border-gray-100 active:scale-[0.98] transition-transform">
                    <span className={`text-lg font-black w-7 text-center ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-gray-600' : idx === 2 ? 'text-amber-600' : 'text-gray-500'}`}>{idx + 1}</span>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{market.name}</p>
                      <p className="text-xs text-gray-600">{market.marketName} · {market.category}</p>
                    </div>
                    {market.hasDiscount && <DiscountBadge percent={market.maxDiscount} size="sm" />}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  )
}
