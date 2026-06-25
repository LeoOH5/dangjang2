'use client'
import { useRouter } from 'next/navigation'
import { Store, ChevronRight, Info, FileText, Shield, Headphones } from 'lucide-react'

export default function MyPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gray-50 pb-nav">
      <div className="bg-white px-4 pt-safe-top pb-4 border-b border-gray-100">
        <h1 className="text-lg font-bold">마이</h1>
      </div>

      <div className="px-4 py-4 space-y-4">
        <div className="bg-gradient-to-r from-orange-500 to-amber-400 rounded-2xl p-5 text-white">
          <p className="font-black text-lg">당장</p>
          <p className="text-orange-100 text-sm mt-1">전통시장 마감할인 플랫폼</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <button
            onClick={() => router.push('/owner/login')}
            className="w-full flex items-center gap-4 px-4 py-4 active:bg-gray-50"
          >
            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
              <Store size={20} className="text-orange-500" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-bold text-gray-900">사장님 로그인</p>
              <p className="text-xs text-gray-600">가게를 등록하고 할인을 설정하세요</p>
            </div>
            <ChevronRight size={18} className="text-gray-500" />
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <div className="flex items-start gap-3">
            <Info size={18} className="text-gray-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-gray-700 text-sm">이용 안내</p>
              <ul className="text-xs text-gray-600 mt-2 space-y-1 leading-relaxed">
                <li>• 포장 주문 후 가게에서 번호표를 보여주세요</li>
                <li>• 결제는 가게에서 직접 진행됩니다 (현금/카드)</li>
                <li>• 마감할인 상품은 수량이 한정되어 있어요</li>
                <li>• 할인 시간이 지나면 정가로 판매될 수 있어요</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden divide-y divide-gray-100">
          {[
            { icon: FileText, label: '이용약관', href: '/terms' },
            { icon: Shield, label: '개인정보처리방침', href: '/privacy' },
            { icon: Headphones, label: '고객센터', href: '/support' },
          ].map(({ icon: Icon, label, href }) => (
            <button
              key={href}
              onClick={() => router.push(href)}
              className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-gray-50"
            >
              <Icon size={18} className="text-gray-600" />
              <span className="flex-1 text-left text-sm font-medium text-gray-700">{label}</span>
              <ChevronRight size={16} className="text-gray-500" />
            </button>
          ))}
        </div>

        <p className="text-center text-xs text-gray-500">당장 v1.0 · 전통시장 마감할인</p>
      </div>
    </div>
  )
}
