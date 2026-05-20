'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Search, X } from 'lucide-react'
import Link from 'next/link'
import { DiscountBadge } from '@/components/discount-badge'
import { formatPrice } from '@/lib/utils'

interface SearchResults {
  markets: Array<{
    id: string
    name: string
    marketName: string
    category: string
    rating: number
  }>
  menuItems: Array<{
    id: string
    name: string
    originalPrice: number
    description: string
    market: { id: string; name: string; marketName: string }
    discount: { discountPercent: number; discountedPrice: number } | null
  }>
}

const RECENT_KEY = 'dangjangtoss-recent-searches'

export default function SearchPage() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [recents, setRecents] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    const stored = localStorage.getItem(RECENT_KEY)
    if (stored) setRecents(JSON.parse(stored))
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length >= 1) {
        doSearch(query)
      } else {
        setResults(null)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  async function doSearch(q: string) {
    setLoading(true)
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
    const data = await res.json()
    setResults(data)
    setLoading(false)
    if (q.trim()) {
      const updated = [q, ...recents.filter((r) => r !== q)].slice(0, 10)
      setRecents(updated)
      localStorage.setItem(RECENT_KEY, JSON.stringify(updated))
    }
  }

  function clearRecent(term: string) {
    const updated = recents.filter((r) => r !== term)
    setRecents(updated)
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated))
  }

  const categoryEmoji: Record<string, string> = {
    반찬: '🍱', 과일: '🍎', 분식: '🍢', 채소: '🥬', 수산: '🐟', 떡: '🍡', 육류: '🥩', 기타: '🛒',
  }

  return (
    <div className="bg-gray-50 min-h-screen pb-nav">
      {/* Header */}
      <div className="bg-white px-4 pt-12 pb-3 sticky top-0 z-40 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()}>
            <ArrowLeft size={22} className="text-gray-700" />
          </button>
          <div className="flex-1 flex items-center gap-2 bg-gray-100 rounded-xl px-4 py-2.5">
            <Search size={16} className="text-gray-400 shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="음식, 가게, 시장 검색"
              className="flex-1 bg-transparent text-sm outline-none text-gray-900"
            />
            {query && (
              <button onClick={() => setQuery('')}>
                <X size={16} className="text-gray-400" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 py-4">
        {/* Recent searches */}
        {!query && recents.length > 0 && (
          <section className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-900 text-sm">최근 검색어</h2>
              <button
                onClick={() => {
                  setRecents([])
                  localStorage.removeItem(RECENT_KEY)
                }}
                className="text-xs text-gray-400"
              >
                전체 삭제
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recents.map((term) => (
                <div key={term} className="flex items-center gap-1 bg-white border border-gray-200 rounded-full px-3 py-1.5">
                  <button onClick={() => setQuery(term)} className="text-sm text-gray-700">{term}</button>
                  <button onClick={() => clearRecent(term)}>
                    <X size={12} className="text-gray-400" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />)}
          </div>
        )}

        {/* Results */}
        {!loading && results && (
          <div className="space-y-6">
            {results.markets.length > 0 && (
              <section>
                <h2 className="font-bold text-gray-900 mb-3">가게 ({results.markets.length})</h2>
                <div className="space-y-2">
                  {results.markets.map((m) => (
                    <Link key={m.id} href={`/market/${m.id}`}>
                      <div className="bg-white rounded-2xl p-4 flex items-center gap-3 border border-gray-100 active:scale-[0.98] transition-transform">
                        <span className="text-3xl">{categoryEmoji[m.category] || '🛒'}</span>
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{m.name}</p>
                          <p className="text-xs text-gray-400">{m.marketName} · {m.category}</p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {results.menuItems.length > 0 && (
              <section>
                <h2 className="font-bold text-gray-900 mb-3">메뉴 ({results.menuItems.length})</h2>
                <div className="space-y-2">
                  {results.menuItems.map((item) => (
                    <Link key={item.id} href={`/market/${item.market?.id}`}>
                      <div className="bg-white rounded-2xl p-4 flex items-center gap-3 border border-gray-100 active:scale-[0.98] transition-transform">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-gray-900 text-sm">{item.name}</p>
                            {item.discount && <DiscountBadge percent={item.discount.discountPercent} size="sm" />}
                          </div>
                          <p className="text-xs text-gray-400">{item.market?.name} · {item.market?.marketName}</p>
                          <div className="flex items-center gap-2 mt-1">
                            {item.discount ? (
                              <>
                                <span className="text-xs text-gray-400 line-through">{formatPrice(item.originalPrice)}</span>
                                <span className="text-sm font-bold text-orange-500">{formatPrice(item.discount.discountedPrice)}</span>
                              </>
                            ) : (
                              <span className="text-sm font-bold text-gray-900">{formatPrice(item.originalPrice)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {results.markets.length === 0 && results.menuItems.length === 0 && (
              <div className="text-center py-16 text-gray-400">
                <p className="text-4xl mb-2">🔍</p>
                <p className="font-medium text-gray-500">"{query}" 검색 결과가 없어요</p>
                <p className="text-sm mt-1">다른 키워드로 검색해보세요</p>
              </div>
            )}
          </div>
        )}

        {/* Empty state */}
        {!query && recents.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-2">🔍</p>
            <p className="text-sm">원하는 음식이나 가게를 검색해보세요</p>
          </div>
        )}
      </div>
    </div>
  )
}
