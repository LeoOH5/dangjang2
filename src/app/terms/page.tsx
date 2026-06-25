'use client'
import { SubPageHeader } from '@/components/sub-page-header'
import { BUSINESS, field } from '@/lib/business-info'

// ⚠️ 초안 — 법무 검토 후 src/lib/business-info.ts 의 값을 실제 정보로 교체하세요.
export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50 pb-nav">
      <SubPageHeader title="이용약관" />
      <div className="px-4 py-5 text-sm text-gray-700 leading-relaxed space-y-5">
        <p className="text-xs text-gray-600">
          시행일: {field(BUSINESS.effectiveDate, '시행일')} · 본 약관은 초안이며 법무 검토 후 확정됩니다.
        </p>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">제1조 (목적)</h2>
          <p className="text-gray-600">
            본 약관은 당장(이하 “서비스”)이 제공하는 전통시장 마감할인 음식의 주문·픽업 중개
            서비스 이용에 관한 조건을 정합니다.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">제2조 (서비스의 성격)</h2>
          <p className="text-gray-600">
            서비스는 손님과 가게(사장님)를 연결하는 <b>중개 플랫폼</b>이며, 음식의 판매 주체는 각
            가게입니다. <b>결제는 픽업 시 가게에서 직접</b> 이루어집니다(현금/카드).
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">제3조 (회원 및 로그인)</h2>
          <p className="text-gray-600">
            서비스 내 로그인은 토스 로그인을 통해 제공됩니다. 사장님은 입점 신청 및 운영자 승인
            절차를 거쳐 가게 관리 기능을 이용할 수 있습니다.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">제4조 (주문 및 취소)</h2>
          <p className="text-gray-600">
            마감할인 상품은 수량이 한정되며, 할인 시간 종료 후 정가로 판매될 수 있습니다. 주문 후
            픽업 및 취소 관련 사항은 각 가게 정책을 따릅니다.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">제5조 (책임의 제한)</h2>
          <p className="text-gray-600">
            서비스는 중개자로서, 음식의 품질·위생·거래에 대한 1차적 책임은 해당 가게에 있습니다.
            서비스는 관련 법령이 허용하는 범위에서 책임을 부담합니다.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">제6조 (문의)</h2>
          <p className="text-gray-600">
            상호: {field(BUSINESS.companyName, '상호')} · 대표자: {field(BUSINESS.representative, '대표자')} · 문의: {field(BUSINESS.email, '문의 이메일')}
          </p>
        </section>
      </div>
    </div>
  )
}
