'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw } from 'lucide-react'
import { BackButton } from '@/components/back-button'
import { useOwnerStore } from '@/lib/owner-store'
import { useHydrated } from '@/lib/use-hydrated'
import { Order, OrderStatus } from '@/lib/types'
import { formatPrice } from '@/lib/utils'
import { getOrdersByMarket, updateOrderStatus } from '@/lib/api'
import { toast } from 'sonner'

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; next?: OrderStatus; nextLabel?: string }> = {
  pending: { label: '접수 대기', color: 'bg-orange-100 text-orange-600', next: 'confirmed', nextLabel: '주문 확인' },
  confirmed: { label: '준비 중', color: 'bg-blue-100 text-blue-600', next: 'ready', nextLabel: '포장 완료' },
  ready: { label: '포장 완료 🎁', color: 'bg-green-100 text-green-600', next: 'completed', nextLabel: '수령 완료' },
  completed: { label: '수령 완료', color: 'bg-gray-100 text-gray-500' },
  cancelled: { label: '취소됨', color: 'bg-red-100 text-red-500' },
}

export default function OwnerOrdersPage() {
  const router = useRouter()
  const { owner } = useOwnerStore()
  const hydrated = useHydrated()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'active' | 'all'>('active')

  useEffect(() => {
    if (!hydrated) return
    if (!owner?.marketId) { router.replace('/owner'); return }
    loadOrders()
    const interval = setInterval(loadOrders, 8000)
    return () => clearInterval(interval)
  }, [owner, hydrated])

  async function loadOrders() {
    const data = await getOrdersByMarket(owner!.marketId!)
    setOrders(data as Order[])
    setLoading(false)
  }

  async function handleStatus(orderId: string, status: OrderStatus) {
    await updateOrderStatus(orderId, status)
    toast.success(STATUS_CONFIG[status].label)
    loadOrders()
  }

  if (!hydrated || !owner) return null

  const displayOrders = filter === 'active'
    ? orders.filter((o) => o.status === 'pending' || o.status === 'confirmed' || o.status === 'ready')
    : orders

  const pendingCount = orders.filter((o) => o.status === 'pending').length

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      <div className="bg-white px-4 pt-safe-top pb-4 sticky top-0 z-40 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BackButton onClick={() => router.back()} />
            <h1 className="text-lg font-bold">주문 현황</h1>
            {pendingCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-black px-2 py-0.5 rounded-full animate-pulse">
                {pendingCount}
              </span>
            )}
          </div>
          <button onClick={loadOrders} className="p-2">
            <RefreshCw size={18} className="text-gray-500" />
          </button>
        </div>
        <div className="flex gap-2 mt-3">
          {(['active', 'all'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === f ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {f === 'active' ? '처리 중' : '전체'}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => <div key={i} className="h-32 bg-gray-100 rounded-2xl animate-pulse" />)}
          </div>
        ) : displayOrders.length === 0 ? (
          <div className="text-center py-16 text-gray-600">
            <p className="text-4xl mb-2">📋</p>
            <p className="font-medium text-gray-500">{filter === 'active' ? '처리할 주문이 없어요' : '주문 내역이 없어요'}</p>
          </div>
        ) : (
          displayOrders.map((order) => {
            const config = STATUS_CONFIG[order.status]
            return (
              <div
                key={order.id}
                className={`bg-white rounded-2xl border overflow-hidden ${
                  order.status === 'pending' ? 'border-orange-300' : 'border-gray-100'
                }`}
              >
                <div className="px-4 py-3 flex items-center justify-between border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-orange-500">{order.ticketNumber}</span>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${config.color}`}>{config.label}</span>
                  </div>
                  <p className="text-xs text-gray-600">{new Date(order.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</p>
                </div>

                <div className="px-4 py-3">
                  <p className="text-sm font-bold text-gray-700 mb-1">
                    {order.customerName} ({order.customerPhone})
                  </p>
                  {order.items.map((item, idx) => (
                    <p key={idx} className="text-sm text-gray-600">
                      {item.menuItemName} × {item.quantity}
                    </p>
                  ))}
                  <p className="text-orange-500 font-bold mt-2">{formatPrice(order.totalPrice)}</p>
                </div>

                {config.next && (
                  <div className="px-4 pb-3">
                    <button
                      onClick={() => handleStatus(order.id, config.next!)}
                      className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold text-sm active:scale-[0.98] transition-transform"
                    >
                      {config.nextLabel}
                    </button>
                  </div>
                )}

                {order.status !== 'cancelled' && order.status !== 'completed' && (
                  <div className="px-4 pb-3">
                    <button
                      onClick={() => handleStatus(order.id, 'cancelled')}
                      className="w-full text-red-400 py-1 text-xs font-medium"
                    >
                      주문 취소
                    </button>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
