'use client'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Home, CheckCircle, Clock, Bell } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import { Order } from '@/lib/types'
import { getOrder } from '@/lib/api'

const STATUS_LABELS: Record<string, { label: string; color: string; icon: string }> = {
  pending: { label: '주문 접수 중', color: 'text-orange-500', icon: '⏳' },
  confirmed: { label: '주문 확인됨', color: 'text-blue-500', icon: '✅' },
  ready: { label: '포장 완료! 찾아가세요 🎉', color: 'text-green-500', icon: '🎁' },
  completed: { label: '수령 완료', color: 'text-gray-500', icon: '😊' },
  cancelled: { label: '주문 취소됨', color: 'text-red-500', icon: '❌' },
}

function OrderPageInner() {
  const id = useSearchParams().get('id') ?? ''
  const router = useRouter()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchOrder()
    const interval = setInterval(fetchOrder, 5000)
    return () => clearInterval(interval)
  }, [id])

  async function fetchOrder() {
    try {
      const data = await getOrder(id)
      if (data) setOrder(data as Order)
    } catch {
      // 네트워크 오류 시 기존 표시 유지 (자동 새로고침으로 복구)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">주문 확인 중...</p>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-8 text-center">
        <p className="text-5xl mb-3">🧾</p>
        <p className="font-bold text-gray-700">주문을 찾을 수 없어요</p>
        <p className="text-sm text-gray-600 mt-1">잘못된 주문번호이거나 만료되었어요</p>
        <button
          onClick={() => router.push('/')}
          className="mt-6 bg-orange-500 text-white px-6 py-3 rounded-2xl font-bold active:scale-[0.98] transition-transform"
        >
          홈으로 가기
        </button>
      </div>
    )
  }

  const statusInfo = STATUS_LABELS[order.status] ?? STATUS_LABELS.pending

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top success banner */}
      <div className="bg-gradient-to-b from-orange-500 to-orange-400 px-4 pt-safe-hero pb-8 text-white text-center">
        <CheckCircle size={48} className="mx-auto mb-3 opacity-90" />
        <h1 className="text-2xl font-black">주문 완료!</h1>
        <p className="text-orange-100 text-sm mt-1">가게에서 준비가 되면 알려드려요</p>
      </div>

      <div className="px-4 -mt-4 space-y-4 pb-8">
        {/* Ticket */}
        <div className="bg-white rounded-3xl shadow-lg p-6 text-center border-2 border-orange-100">
          <p className="text-xs text-gray-600 font-medium uppercase tracking-widest mb-2">번호표</p>
          <div className="text-7xl font-black text-orange-500 my-3 tracking-wider">
            {order.ticketNumber}
          </div>
          <p className="text-sm text-gray-600 font-medium">{order.marketName}</p>
          <div className="mt-4 pt-4 border-t border-dashed border-gray-200">
            <div className={`text-lg font-bold ${statusInfo.color} flex items-center justify-center gap-2`}>
              <span>{statusInfo.icon}</span>
              <span>{statusInfo.label}</span>
            </div>
            {order.status === 'pending' && (
              <div className="flex items-center justify-center gap-1 mt-2">
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>
        </div>

        {/* Status hint */}
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <Bell size={18} className="text-orange-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-orange-700 text-sm">포장 준비 안내</p>
              <p className="text-orange-600 text-xs mt-1 leading-relaxed">
                사장님이 주문을 확인하면 준비를 시작해요. 준비가 완료되면 이 화면이 바뀌어요.
                가게에서 번호표를 보여주고 음식을 수령하세요.
              </p>
            </div>
          </div>
        </div>

        {/* Order detail */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
            <p className="font-bold text-gray-900 text-sm">주문 내역</p>
          </div>
          <div className="divide-y divide-gray-100">
            {order.items.map((item, idx) => (
              <div key={idx} className="px-4 py-3 flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-gray-900">{item.menuItemName}</p>
                  <p className="text-xs text-gray-600">× {item.quantity}</p>
                </div>
                <p className="font-bold text-gray-900 text-sm">{formatPrice(item.discountedPrice * item.quantity)}</p>
              </div>
            ))}
          </div>
          <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
            <span className="font-bold text-gray-900">총 결제금액</span>
            <span className="font-black text-orange-500">{formatPrice(order.totalPrice)}</span>
          </div>
        </div>

        {/* Customer info */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <p className="font-bold text-gray-900 text-sm mb-2">주문자 정보</p>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-xs text-gray-600">이름</span>
              <span className="text-xs text-gray-700 font-medium">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-gray-600">연락처</span>
              <span className="text-xs text-gray-700 font-medium">{order.customerPhone}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-1 text-gray-600">
          <Clock size={12} />
          <span className="text-xs">5초마다 자동 새로고침</span>
        </div>

        <button
          onClick={() => router.push('/')}
          className="w-full bg-gray-100 text-gray-700 py-4 rounded-2xl font-bold flex items-center justify-center gap-2"
        >
          <Home size={18} />
          홈으로 돌아가기
        </button>
      </div>
    </div>
  )
}

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
      <OrderPageInner />
    </Suspense>
  )
}
