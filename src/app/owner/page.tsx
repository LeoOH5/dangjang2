'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Store, UtensilsCrossed, Tag, ClipboardList, LogOut, ChevronRight, Bell } from 'lucide-react'
import { useOwnerStore } from '@/lib/owner-store'
import { useHydrated } from '@/lib/use-hydrated'
import { getOrdersByMarket } from '@/lib/api'

export default function OwnerDashboard() {
  const router = useRouter()
  const { owner, logout } = useOwnerStore()
  const hydrated = useHydrated()
  const [pendingCount, setPendingCount] = useState(0)
  const [hasMarket, setHasMarket] = useState(false)

  useEffect(() => {
    if (!hydrated) return
    if (!owner) { router.replace('/owner/login'); return }
    if (owner.marketId) {
      setHasMarket(true)
      getOrdersByMarket(owner.marketId).then((orders) => {
        setPendingCount(orders.filter((o) => o.status === 'pending').length)
      })
    }
  }, [owner, hydrated])

  if (!hydrated || !owner) return null

  const menuItems = [
    {
      href: '/owner/store',
      icon: Store,
      label: hasMarket ? '가게 정보 수정' : '가게 등록하기',
      desc: hasMarket ? '가게 정보를 수정해요' : '가게를 등록하고 시작해요',
      highlight: !hasMarket,
    },
    {
      href: '/owner/menu',
      icon: UtensilsCrossed,
      label: '메뉴 관리',
      desc: '판매할 메뉴를 등록하고 관리해요',
      disabled: !hasMarket,
    },
    {
      href: '/owner/discount',
      icon: Tag,
      label: '할인 설정',
      desc: '마감 시간 할인을 설정해요',
      disabled: !hasMarket,
    },
    {
      href: '/owner/orders',
      icon: ClipboardList,
      label: '주문 현황',
      desc: '들어온 주문을 확인하고 처리해요',
      badge: pendingCount > 0 ? pendingCount : undefined,
      disabled: !hasMarket,
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-orange-500 px-4 pt-14 pb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-orange-100 text-xs font-medium">사장님 모드</p>
            <h1 className="text-white text-xl font-black mt-0.5">{owner.name} 사장님 👋</h1>
          </div>
          <button onClick={() => { logout(); router.replace('/owner/login') }} className="p-2">
            <LogOut size={20} className="text-orange-100" />
          </button>
        </div>
        {pendingCount > 0 && (
          <div className="mt-4 bg-white/20 backdrop-blur-sm rounded-2xl p-3 flex items-center gap-2">
            <Bell size={16} className="text-white animate-bounce" />
            <p className="text-white text-sm font-bold">새 주문이 {pendingCount}건 있어요!</p>
          </div>
        )}
      </div>

      <div className="px-4 py-4 space-y-3">
        {!hasMarket && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4">
            <p className="font-bold text-orange-700">먼저 가게를 등록해주세요 📝</p>
            <p className="text-orange-600 text-sm mt-1">가게 등록 후 메뉴와 할인을 설정할 수 있어요</p>
          </div>
        )}

        {menuItems.map(({ href, icon: Icon, label, desc, highlight, badge, disabled }) => (
          <Link key={href} href={disabled ? '#' : href}>
            <div
              className={`bg-white rounded-2xl p-5 flex items-center gap-4 border active:scale-[0.98] transition-transform ${
                highlight ? 'border-orange-300 bg-orange-50' : 'border-gray-100'
              } ${disabled ? 'opacity-40' : ''}`}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${highlight ? 'bg-orange-500' : 'bg-gray-100'}`}>
                <Icon size={22} className={highlight ? 'text-white' : 'text-gray-600'} />
              </div>
              <div className="flex-1">
                <p className={`font-bold text-base ${highlight ? 'text-orange-600' : 'text-gray-900'}`}>{label}</p>
                <p className="text-gray-600 text-sm mt-0.5">{desc}</p>
              </div>
              <div className="flex items-center gap-2">
                {badge && (
                  <span className="bg-red-500 text-white text-xs font-black px-2 py-0.5 rounded-full animate-pulse">
                    {badge}
                  </span>
                )}
                <ChevronRight size={18} className="text-gray-500" />
              </div>
            </div>
          </Link>
        ))}

        <div className="mt-4 border-t border-gray-200 pt-4">
          <Link href="/" className="text-center block text-sm text-gray-600">
            소비자 화면으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  )
}
