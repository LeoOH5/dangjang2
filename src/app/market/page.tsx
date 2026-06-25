'use client'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { MapPin, Phone, Star, ShoppingBag, Clock, Plus, Minus, ShoppingCart } from 'lucide-react'
import { BackButton } from '@/components/back-button'
import { DiscountBadge } from '@/components/discount-badge'
import { formatPrice, getTimeRemaining, isUrgent } from '@/lib/utils'
import { useCartStore } from '@/lib/cart-store'
import { useHydrated } from '@/lib/use-hydrated'
import { getMarket } from '@/lib/api'
import { toast } from 'sonner'

interface MenuItemWithDiscount {
  id: string
  name: string
  originalPrice: number
  description: string
  isAvailable: boolean
  discount: {
    id: string
    discountPercent: number
    discountedPrice: number
    endTime: string
    quantity: number
    soldCount: number
  } | null
}

interface MarketDetail {
  id: string
  name: string
  marketName: string
  category: string
  address: string
  phone: string
  description: string
  rating: number
  orderCount: number
  isOpen: boolean
}

function MarketPageInner() {
  const id = useSearchParams().get('id') ?? ''
  const router = useRouter()
  const [market, setMarket] = useState<MarketDetail | null>(null)
  const [menuItems, setMenuItems] = useState<MenuItemWithDiscount[]>([])
  const [loading, setLoading] = useState(true)
  const addItem = useCartStore((s) => s.addItem)
  const rawCartItems = useCartStore((s) => s.items)
  const rawTotalCount = useCartStore((s) => s.totalCount())
  const hydrated = useHydrated()
  const cartItems = hydrated ? rawCartItems : []
  const totalCount = hydrated ? rawTotalCount : 0

  useEffect(() => {
    getMarket(id)
      .then((data) => {
        if (data) {
          setMarket(data.market)
          setMenuItems(data.menuItems)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id])

  function handleAdd(item: MenuItemWithDiscount) {
    const price = item.discount ? item.discount.discountedPrice : item.originalPrice
    const percent = item.discount?.discountPercent || 0
    addItem({
      menuItemId: item.id,
      menuItemName: item.name,
      marketId: id,
      marketName: market?.name || '',
      originalPrice: item.originalPrice,
      discountedPrice: price,
      discountPercent: percent,
    })
    toast.success(`${item.name} 담았어요!`, { duration: 1500 })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="h-48 bg-gray-200 animate-pulse" />
        <div className="p-4 space-y-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      </div>
    )
  }

  if (!market) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-8 text-center">
        <p className="text-5xl mb-3">🔍</p>
        <p className="font-bold text-gray-700">가게를 찾을 수 없어요</p>
        <p className="text-sm text-gray-600 mt-1">사라졌거나 잘못된 주소예요</p>
        <button
          onClick={() => router.push('/')}
          className="mt-6 bg-orange-500 text-white px-6 py-3 rounded-2xl font-bold active:scale-[0.98] transition-transform"
        >
          홈으로 가기
        </button>
      </div>
    )
  }

  return (
    <div className="pb-nav bg-gray-50 min-h-screen">
      {/* Hero */}
      <div className="relative">
        <div className="h-48 bg-gradient-to-br from-orange-200 to-amber-100 flex items-center justify-center">
          <span className="text-8xl opacity-80">
            {market.category === '반찬' ? '🍱' : market.category === '과일' ? '🍎' : market.category === '분식' ? '🍢' : '🛒'}
          </span>
        </div>
        <BackButton
          onClick={() => router.back()}
          iconSize={18}
          className="absolute top-safe left-4 w-9 h-9 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm"
        />
      </div>

      {/* Market Info */}
      <div className="bg-white px-4 py-4 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-black text-gray-900">{market.name}</h1>
            <div className="flex items-center gap-1 mt-1">
              <MapPin size={12} className="text-gray-600" />
              <span className="text-xs text-gray-600">{market.marketName}</span>
            </div>
          </div>
          <span className={`text-sm font-bold px-2 py-1 rounded-full ${market.isOpen ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
            {market.isOpen ? '영업중' : '영업종료'}
          </span>
        </div>
        <p className="text-sm text-gray-500 mt-2">{market.description}</p>
        <div className="flex items-center gap-4 mt-3">
          <div className="flex items-center gap-1">
            <Star size={14} className="text-yellow-400 fill-yellow-400" />
            <span className="text-sm font-semibold">{market.rating || '신규'}</span>
          </div>
          <div className="flex items-center gap-1">
            <ShoppingBag size={14} className="text-gray-600" />
            <span className="text-sm text-gray-500">{market.orderCount}건</span>
          </div>
          <div className="flex items-center gap-1">
            <Phone size={14} className="text-gray-600" />
            <span className="text-sm text-gray-500">{market.phone}</span>
          </div>
        </div>
      </div>

      {/* Menu */}
      <div className="px-4 py-4">
        <h2 className="font-bold text-gray-900 mb-3">메뉴</h2>
        <div className="space-y-3">
          {menuItems.map((item) => {
            const inCart = cartItems.find((c) => c.menuItemId === item.id)
            const urgent = item.discount ? isUrgent(item.discount.endTime) : false
            const remaining = item.discount ? item.discount.quantity - item.discount.soldCount : null

            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl p-4 border ${urgent ? 'border-red-200' : 'border-gray-100'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-gray-900">{item.name}</p>
                      {item.discount && (
                        <DiscountBadge percent={item.discount.discountPercent} size="sm" urgent={urgent} />
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mt-0.5">{item.description}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      {item.discount ? (
                        <>
                          <span className="text-sm text-gray-600 line-through">{formatPrice(item.originalPrice)}</span>
                          <span className="font-bold text-orange-500">{formatPrice(item.discount.discountedPrice)}</span>
                          <div className="flex items-center gap-1">
                            <Clock size={12} className={urgent ? 'text-red-400' : 'text-gray-600'} />
                            <span className={`text-xs ${urgent ? 'text-red-500 font-semibold' : 'text-gray-600'}`}>
                              {getTimeRemaining(item.discount.endTime)}
                            </span>
                          </div>
                          {remaining !== null && (
                            <span className="text-xs text-gray-600">{remaining}개 남음</span>
                          )}
                        </>
                      ) : (
                        <span className="font-bold text-gray-900">{formatPrice(item.originalPrice)}</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleAdd(item)}
                    disabled={!item.isAvailable}
                    aria-label={`${item.name} 담기`}
                    className="shrink-0 bg-orange-500 text-white rounded-2xl px-4 py-3 font-bold text-base flex items-center gap-1 active:scale-95 transition-transform disabled:opacity-40"
                  >
                    <Plus size={20} /> 담기
                  </button>
                </div>
                {inCart && (
                  <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-sm text-orange-500 font-semibold">장바구니에 {inCart.quantity}개 담겨 있어요</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Cart CTA */}
      {totalCount > 0 && (
        <div className="fixed bottom-20 left-0 right-0 px-4 z-40 max-w-lg mx-auto">
          <button
            onClick={() => router.push('/cart')}
            className="w-full bg-orange-500 text-white py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform"
          >
            <ShoppingCart size={20} />
            장바구니 보기 ({totalCount}개)
          </button>
        </div>
      )}
    </div>
  )
}

export default function MarketPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
      <MarketPageInner />
    </Suspense>
  )
}
