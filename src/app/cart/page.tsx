'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Minus, Trash2, ShoppingCart } from 'lucide-react'
import { BackButton } from '@/components/back-button'
import { useCartStore } from '@/lib/cart-store'
import { useHydrated } from '@/lib/use-hydrated'
import { formatPrice } from '@/lib/utils'
import { createOrder } from '@/lib/api'
import { customerLoginWithToss } from '@/lib/toss-auth'
import { toast } from 'sonner'

export default function CartPage() {
  const router = useRouter()
  const { items: rawItems, updateQuantity, removeItem, clearCart, totalPrice } = useCartStore()
  const hydrated = useHydrated()
  const items = hydrated ? rawItems : []
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [nameFromToss, setNameFromToss] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // 토스 안에서는 토스 로그인으로 이름을 자동 입력(개인정보 최소수집 + 본인확인).
  // 토스 밖이거나 복호화 키 미설정/실패 시엔 그냥 수동 입력으로 둔다.
  useEffect(() => {
    let alive = true
    customerLoginWithToss()
      .then((r) => {
        if (alive && r?.name) {
          setCustomerName(r.name)
          setNameFromToss(true)
        }
      })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  const marketGroups = items.reduce<Record<string, typeof items>>((acc, item) => {
    if (!acc[item.marketId]) acc[item.marketId] = []
    acc[item.marketId].push(item)
    return acc
  }, {})

  const marketIds = Object.keys(marketGroups)
  const isMixedMarkets = marketIds.length > 1

  async function handleOrder() {
    if (!customerName.trim()) { toast.error('이름을 입력해주세요'); return }
    if (!customerPhone.trim()) { toast.error('전화번호를 입력해주세요'); return }
    if (isMixedMarkets) { toast.error('한 가게씩만 주문 가능해요'); return }

    setSubmitting(true)
    const marketId = marketIds[0]

    try {
      const order = await createOrder({
        marketId,
        items: items.map((i) => ({
          menuItemId: i.menuItemId,
          menuItemName: i.menuItemName,
          originalPrice: i.originalPrice,
          discountedPrice: i.discountedPrice,
          quantity: i.quantity,
        })),
        totalPrice: totalPrice(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
      })
      if (order) {
        clearCart()
        router.push(`/order?id=${order.id}`)
      } else {
        toast.error('주문에 실패했어요')
        setSubmitting(false)
      }
    } catch {
      toast.error('주문에 실패했어요')
      setSubmitting(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <div className="bg-white px-4 pt-safe-top pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <BackButton onClick={() => router.back()} />
            <h1 className="text-lg font-bold">장바구니</h1>
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-gray-600">
          <ShoppingCart size={48} className="mb-3 opacity-30" />
          <p className="font-medium text-gray-500">장바구니가 비었어요</p>
          <p className="text-sm mt-1">마음에 드는 음식을 담아보세요</p>
          <button
            onClick={() => router.push('/')}
            className="mt-6 bg-orange-500 text-white px-6 py-3 rounded-2xl font-bold"
          >
            가게 둘러보기
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-40">
      <div className="bg-white px-4 pt-safe-top pb-4 sticky top-0 z-40 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <BackButton onClick={() => router.back()} />
          <h1 className="text-lg font-bold">장바구니</h1>
          <span className="text-orange-500 font-bold text-sm">({items.length})</span>
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {isMixedMarkets && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
            <p className="text-red-600 text-sm font-medium">⚠️ 여러 가게의 상품이 담겨 있어요</p>
            <p className="text-red-500 text-xs mt-1">한 가게씩만 주문할 수 있어요. 하나를 선택해 나머지를 삭제해주세요.</p>
          </div>
        )}

        {Object.entries(marketGroups).map(([marketId, groupItems]) => (
          <div key={marketId} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
              <p className="font-bold text-gray-900 text-sm">{groupItems[0].marketName}</p>
            </div>
            <div className="divide-y divide-gray-100">
              {groupItems.map((item) => (
                <div key={item.menuItemId} className="px-4 py-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-sm">{item.menuItemName}</p>
                      {item.discountPercent > 0 && (
                        <p className="text-xs text-gray-600 line-through">{formatPrice(item.originalPrice)}</p>
                      )}
                      <p className="text-orange-500 font-bold text-sm mt-0.5">
                        {formatPrice(item.discountedPrice)} × {item.quantity}
                        <span className="text-gray-700 ml-1">= {formatPrice(item.discountedPrice * item.quantity)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      <button
                        onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                        aria-label="수량 줄이기"
                        className="w-10 h-10 border-2 border-gray-300 rounded-full flex items-center justify-center active:scale-90"
                      >
                        <Minus size={18} />
                      </button>
                      <span className="w-8 text-center font-bold text-lg">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                        aria-label="수량 늘리기"
                        className="w-10 h-10 bg-orange-500 text-white rounded-full flex items-center justify-center active:scale-90"
                      >
                        <Plus size={18} />
                      </button>
                      <button
                        onClick={() => removeItem(item.menuItemId)}
                        aria-label="삭제"
                        className="ml-1 w-10 h-10 flex items-center justify-center text-gray-500 active:scale-90"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Customer info */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <h3 className="font-bold text-gray-900 mb-3">주문자 정보</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">
                이름
                {nameFromToss && <span className="ml-1 text-orange-500">· 토스 계정에서 불러왔어요</span>}
              </label>
              <input
                value={customerName}
                onChange={(e) => { setCustomerName(e.target.value); setNameFromToss(false) }}
                placeholder="홍길동"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">전화번호</label>
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="010-0000-0000"
                type="tel"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-orange-400"
              />
            </div>
          </div>
        </div>

        {/* Total */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <span className="font-bold text-gray-900">총 결제금액</span>
            <span className="text-xl font-black text-orange-500">{formatPrice(totalPrice())}</span>
          </div>
          <p className="text-xs text-gray-600 mt-1">가게에서 직접 결제 (현금/카드)</p>
        </div>
      </div>

      {/* Order button */}
      <div className="fixed bottom-20 left-0 right-0 px-4 z-40 max-w-lg mx-auto">
        <button
          onClick={handleOrder}
          disabled={submitting || isMixedMarkets}
          className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black text-base shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50"
        >
          {submitting ? '주문 중...' : `${formatPrice(totalPrice())} 포장 주문하기`}
        </button>
      </div>
    </div>
  )
}
