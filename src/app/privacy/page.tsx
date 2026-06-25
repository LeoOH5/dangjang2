'use client'
import { SubPageHeader } from '@/components/sub-page-header'
import { BUSINESS, field } from '@/lib/business-info'

// ⚠️ 초안 — 법무 검토 후 src/lib/business-info.ts 의 값을 실제 정보로 교체하세요.
export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 pb-nav">
      <SubPageHeader title="개인정보처리방침" />
      <div className="px-4 py-5 text-sm text-gray-700 leading-relaxed space-y-5">
        <p className="text-xs text-gray-600">
          시행일: {field(BUSINESS.effectiveDate, '시행일')} · 본 방침은 초안이며 법무 검토 후 확정됩니다.
        </p>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">1. 수집하는 개인정보 항목</h2>
          <p>당장(이하 “서비스”)은 마감할인 음식의 주문·픽업 중개를 위해 아래 정보를 수집합니다.</p>
          <ul className="list-disc pl-5 space-y-1 text-gray-600">
            <li>손님: 토스 로그인 식별키(userKey) 및 이름, 주문 내역(메뉴·수량·금액)</li>
            <li>픽업 연락을 위해 입력하는 경우: 휴대전화번호</li>
            <li>사장님: 토스 사용자 식별키(userKey), 가게·메뉴·할인 정보</li>
          </ul>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">2. 이용 목적</h2>
          <ul className="list-disc pl-5 space-y-1 text-gray-600">
            <li>마감할인 상품 주문 접수 및 가게로의 픽업 중개</li>
            <li>주문 상태 안내, 본인 식별 및 부정 이용 방지</li>
          </ul>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">3. 보유 및 이용 기간</h2>
          <p className="text-gray-600">
            수집 목적 달성 시 지체 없이 파기합니다. 단, 관계 법령에 따라 보존이 필요한 경우 해당 기간
            동안 보관합니다(예: 전자상거래법상 거래기록).
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">4. 제3자 제공</h2>
          <p className="text-gray-600">
            주문 픽업을 위해 주문자가 선택한 가게(사장님)에게 주문 내역 및 픽업 연락 정보가 제공됩니다.
            그 외에는 법령에 근거하거나 이용자 동의가 있는 경우를 제외하고 제공하지 않습니다.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">5. 이용자 권리</h2>
          <p className="text-gray-600">
            이용자는 자신의 개인정보 열람·정정·삭제·처리정지를 요청할 수 있으며, 토스 로그인 연결
            해제 시 관련 식별 정보는 더 이상 이용되지 않습니다.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-gray-900">6. 개인정보 보호책임자 / 문의</h2>
          <p className="text-gray-600">
            상호: {field(BUSINESS.companyName, '상호')} · 대표자: {field(BUSINESS.representative, '대표자')} · 사업자등록번호: {field(BUSINESS.registrationNumber, '000-00-00000')}<br />
            문의: {field(BUSINESS.email, '문의 이메일')}{BUSINESS.phone ? ` / ${BUSINESS.phone}` : ''}
          </p>
        </section>
      </div>
    </div>
  )
}
