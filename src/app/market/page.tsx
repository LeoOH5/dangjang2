'use client'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { ArrowLeft, MapPin, Phone, Star, ShoppingBag, Clock, Plus, Minus, ShoppingCart } from 'lucide-react'
import { DiscountBadge } from '@/components/discount-badge'
import { formatPrice, getTimeRemaining, isUrgent } from '@/lib/utils'
import { useCartStore } from '@/lib/cart-store'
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
  const cartItems = useCartStore((s) => s.items)
  const totalCount = useCartStore((s) => s.totalCount())

  useEffect(() => {
    getMarket(id).then((data) => {
      if (data) {
        setMarket(data.market)
        setMenuItems(data.menuItems)
      }
      setLoading(false)
    })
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

  if (!market) return null

  return (
    <div className="pb-nav bg-gray-50 min-h-screen">
      {/* Hero */}
      <div className="relative">
        <div className="h-48 bg-gradient-to-br from-orange-200 to-amber-100 flex items-center justify-center">
          <span className="text-8xl opacity-80">
            {market.category === '반찬' ? '🍱' : market.category === '과일' ? '🍎' : market.category === '분식' ? '🍢' : '🛒'}
          </span>
        </div>
        <button
          onClick={() => router.back()}
          className="absolute top-12 left-4 w-9 h-9 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm"
        >
          <ArrowLeft size={18} className="text-gray-700" />
        </button>
      </div>

      {/* Market Info */}
      <div className="bg-white px-4 py-4 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-black text-gray-900">{market.name}</h1>
            <div className="flex items-center gap-1 mt-1">
              <MapPin size={12} className="text-gray-400" />
              <span className="text-xs text-gray-400">{market.marketName}</span>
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
            <ShoppingBag size={14} className="text-gray-400" />
            <span className="text-sm text-gray-500">{market.orderCount}건</span>
          </div>
          <div className="flex items-center gap-1">
            <Phone size={14} className="text-gray-400" />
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
                    <p className="text-sm text-gray-400 mt-0.5">{item.description}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      {item.discount ? (
                        <>
                          <span className="text-sm text-gray-400 line-through">{formatPrice(item.originalPrice)}</span>
                          <span className="font-bold text-orange-500">{formatPrice(item.discount.discountedPrice)}</span>
                          <div className="flex items-center gap-1">
                            <Clock size={12} className={urgent ? 'text-red-400' : 'text-gray-400'} />
                            <span className={`text-xs ${urgent ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
                              {getTimeRemaining(item.discount.endTime)}
                            </span>
                          </div>
                          {remaining !== null && (
                            <span className="text-xs text-gray-400">{remaining}개 남음</span>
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
                    className="w-10 h-10 bg-orange-500 text-white rounded-full flex items-center justify-center active:scale-90 transition-transform disabled:opacity-40 shrink-0"
                  >
                    <Plus size={20} />
                  </button>
                </div>
                {inCart && (
                  <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-xs text-orange-500 font-medium">장바구니에 {inCart.quantity}개 있어요</span>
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
