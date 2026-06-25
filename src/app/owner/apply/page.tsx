'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Store, CheckCircle2 } from 'lucide-react'
import { SubPageHeader } from '@/components/sub-page-header'
import { submitOwnerApplication } from '@/lib/api'
import { getCustomerKey } from '@/lib/toss-auth'
import { toast } from 'sonner'

export default function OwnerApplyPage() {
  const router = useRouter()
  const [shopName, setShopName] = useState('')
  const [contact, setContact] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit() {
    if (!shopName.trim()) { toast.error('가게명을 입력해주세요'); return }
    if (!contact.trim()) { toast.error('연락처를 입력해주세요'); return }
    setLoading(true)
    try {
      const tossUserKey = await getCustomerKey() // 참고용 식별키 (승인 시 매칭에 도움)
      await submitOwnerApplication({ shopName: shopName.trim(), contact: contact.trim(), tossUserKey })
      setDone(true)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : '신청에 실패했어요')
    }
    setLoading(false)
  }

  if (done) {
    return (
      <div className="min-h-screen bg-gray-50">
        <SubPageHeader title="입점 신청" />
        <div className="flex flex-col items-center justify-center px-8 text-center pt-24">
          <CheckCircle2 size={56} className="text-orange-500 mb-4" />
          <p className="font-black text-lg text-gray-900">신청이 접수됐어요</p>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            운영자 확인 후 입력하신 연락처로 안내드릴게요.
            <br />승인되면 토스 로그인으로 가게 관리를 시작할 수 있어요.
          </p>
          <button
            onClick={() => router.replace('/')}
            className="mt-8 bg-orange-500 text-white px-6 py-3 rounded-2xl font-bold active:scale-[0.98] transition-transform"
          >
            홈으로 가기
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SubPageHeader title="입점 신청" />
      <div className="px-4 py-6">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-orange-100 rounded-3xl flex items-center justify-center mx-auto mb-3">
            <Store size={32} className="text-orange-500" />
          </div>
          <h2 className="text-lg font-black text-gray-900">당장에 입점하기</h2>
          <p className="text-gray-600 text-sm mt-1">간단히 신청하면 운영자가 확인 후 연락드려요</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
          <div>
            <label className="text-sm font-bold text-gray-700 block mb-2">가게명</label>
            <input
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="예) 행복반찬"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-orange-400"
            />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-700 block mb-2">연락처</label>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="전화번호 또는 이메일"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-orange-400"
            />
            <p className="text-xs text-gray-600 mt-1">승인 안내를 받을 연락처예요</p>
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black text-base disabled:opacity-60 active:scale-[0.98] transition-transform"
          >
            {loading ? '신청 중...' : '입점 신청하기'}
          </button>
        </div>

        <p className="text-center text-xs text-gray-600 mt-4 leading-relaxed">
          신청 시{' '}
          <button onClick={() => router.push('/terms')} className="text-gray-600 underline">이용약관</button>
          {' '}및{' '}
          <button onClick={() => router.push('/privacy')} className="text-gray-600 underline">개인정보처리방침</button>
          에 동의하게 돼요.
        </p>
      </div>
    </div>
  )
}
