'use client'
import { SubPageHeader } from '@/components/sub-page-header'
import { Mail, MessageCircle, Clock } from 'lucide-react'
import { BUSINESS, field } from '@/lib/business-info'

// ⚠️ src/lib/business-info.ts 의 값을 실제 연락처/정보로 교체하세요.
export default function SupportPage() {
  return (
    <div className="min-h-screen bg-gray-50 pb-nav">
      <SubPageHeader title="고객센터" />
      <div className="px-4 py-5 space-y-4">
        <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100">
          <a href={`mailto:${BUSINESS.email}`} className="flex items-center gap-3 px-4 py-4 active:bg-gray-50">
            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
              <Mail size={18} className="text-orange-500" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-gray-900 text-sm">이메일 문의</p>
              <p className="text-xs text-gray-600">{field(BUSINESS.email, '문의 이메일')}</p>
            </div>
          </a>
          {BUSINESS.kakaoChannelUrl && (
            <a href={BUSINESS.kakaoChannelUrl} className="flex items-center gap-3 px-4 py-4 active:bg-gray-50">
              <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                <MessageCircle size={18} className="text-orange-500" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-gray-900 text-sm">채팅 문의</p>
                <p className="text-xs text-gray-600">카카오톡 채널 {field(BUSINESS.kakaoChannelName, '채널명')}</p>
              </div>
            </a>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Clock size={16} className="text-gray-600" />
            <p className="font-bold text-gray-700 text-sm">운영 시간</p>
          </div>
          <p className="text-xs text-gray-500">평일 {field(BUSINESS.supportHours, '00:00 ~ 00:00')} · 주말·공휴일 휴무</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <p className="font-bold text-gray-700 text-sm mb-2">자주 묻는 질문</p>
          <ul className="text-xs text-gray-500 space-y-2 leading-relaxed">
            <li><b className="text-gray-700">Q. 결제는 어디서 하나요?</b><br />픽업 시 가게에서 직접 결제해요(현금/카드).</li>
            <li><b className="text-gray-700">Q. 주문을 취소하고 싶어요.</b><br />가게에 직접 문의해 주세요. 마감할인 특성상 취소가 제한될 수 있어요.</li>
            <li><b className="text-gray-700">Q. 사장님으로 입점하고 싶어요.</b><br />마이 → 사장님 로그인 → 입점 신청에서 신청할 수 있어요.</li>
          </ul>
        </div>

        <p className="text-center text-xs text-gray-500">상호 {field(BUSINESS.companyName, '상호')} · 사업자등록번호 {field(BUSINESS.registrationNumber, '000-00-00000')}</p>
      </div>
    </div>
  )
}
