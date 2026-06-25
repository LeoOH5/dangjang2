'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Store, ShieldCheck } from 'lucide-react'
import { BackButton } from '@/components/back-button'
import { useOwnerStore } from '@/lib/owner-store'
import { loginOwner, registerOwner } from '@/lib/api'
import { getEnvironment, isTossLoginConfigured, ownerLoginWithToss, type RunEnv } from '@/lib/toss-auth'
import { toast } from 'sonner'

export default function OwnerLoginPage() {
  const router = useRouter()
  const login = useOwnerStore((s) => s.login)
  const [env, setEnv] = useState<RunEnv | null>(null)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    getEnvironment().then(setEnv)
  }, [])

  const inToss = env === 'toss' || env === 'sandbox'
  const tossReady = isTossLoginConfigured()

  async function handleTossLogin() {
    setLoading(true)
    try {
      const owner = await ownerLoginWithToss()
      login({ id: owner.id, name: owner.name, phone: owner.phone ?? '', marketId: owner.marketId, token: owner.token })
      router.replace('/owner')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : '토스 로그인 실패')
    }
    setLoading(false)
  }

  async function handleLogin() {
    if (!phone || !pin) { toast.error('전화번호와 PIN을 입력해주세요'); return }
    setLoading(true)
    try {
      const owner = await loginOwner(phone, pin)
      login(owner)
      router.replace('/owner')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : '로그인 실패')
    }
    setLoading(false)
  }

  async function handleRegister() {
    if (!name || !phone || !pin || pin.length !== 4) {
      toast.error('모든 항목을 올바르게 입력해주세요')
      return
    }
    setLoading(true)
    try {
      const owner = await registerOwner(name, phone, pin)
      login(owner)
      router.replace('/owner')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : '가입 실패')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white px-4 pt-safe-top pb-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <BackButton onClick={() => router.push('/')} />
          <h1 className="text-lg font-bold">사장님 로그인</h1>
        </div>
      </div>

      <div className="px-4 py-8">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-orange-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
            <Store size={40} className="text-orange-500" />
          </div>
          <h2 className="text-xl font-black text-gray-900">당장 사장님</h2>
          <p className="text-gray-600 text-sm mt-1">마감할인을 시작해보세요</p>
        </div>

        {/* 환경 감지 전: 로딩 */}
        {env === null && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center text-gray-600 text-sm">
            로그인 방식을 확인하는 중...
          </div>
        )}

        {/* 토스 앱 안: 토스 로그인만 허용 (정책) */}
        {env !== null && inToss && (
          <div className="space-y-4">
            {/* 인트로: 서비스 목적 안내 */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <p className="font-bold text-gray-900 text-sm">사장님 가게 관리</p>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                마감 시간에 남은 음식을 할인 등록하고, 들어온 픽업 주문을 관리해요.
                토스 로그인으로 본인 확인 후, 입점 승인된 사장님만 이용할 수 있어요.
              </p>
            </div>

            {tossReady ? (
              <button
                onClick={handleTossLogin}
                disabled={loading}
                className="w-full bg-[#0064FF] text-white py-4 rounded-2xl font-black text-base disabled:opacity-60 active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
              >
                <ShieldCheck size={20} />
                {loading ? '로그인 중...' : '토스로 로그인'}
              </button>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center">
                <p className="text-amber-700 text-sm font-bold">토스 로그인 준비 중</p>
                <p className="text-amber-600 text-xs mt-1 leading-relaxed">
                  토스 개발자 콘솔에서 로그인 키 발급 후 이용할 수 있어요.
                </p>
              </div>
            )}

            {/* 약관 동의 안내 */}
            <p className="text-center text-xs text-gray-600 leading-relaxed">
              로그인 시{' '}
              <button onClick={() => router.push('/terms')} className="text-gray-600 underline">이용약관</button>
              {' '}및{' '}
              <button onClick={() => router.push('/privacy')} className="text-gray-600 underline">개인정보처리방침</button>
              에 동의하게 돼요.
            </p>

            {/* 입점 신청 진입 */}
            <button
              onClick={() => router.push('/owner/apply')}
              className="w-full bg-gray-100 text-gray-700 py-3.5 rounded-2xl font-bold text-sm active:scale-[0.98] transition-transform"
            >
              아직 입점 전이에요 · 입점 신청하기
            </button>
          </div>
        )}

        {/* 일반 웹/개발 환경: 전화+PIN 폴백 */}
        {env !== null && !inToss && (
          <>
            <div className="flex bg-gray-100 rounded-2xl p-1 mb-6">
              {(['login', 'register'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                    mode === m ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
                  }`}
                >
                  {m === 'login' ? '로그인' : '가입하기'}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="text-sm font-bold text-gray-700 block mb-2">사장님 이름</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="홍길동"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-orange-400"
                  />
                </div>
              )}
              <div>
                <label className="text-sm font-bold text-gray-700 block mb-2">전화번호</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="010-0000-0000"
                  type="tel"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="text-sm font-bold text-gray-700 block mb-2">PIN 4자리</label>
                <input
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="0000"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base text-center tracking-[0.5em] outline-none focus:border-orange-400"
                />
                {mode === 'register' && <p className="text-xs text-gray-600 mt-1">숫자 4자리를 설정하세요</p>}
              </div>

              <button
                onClick={mode === 'login' ? handleLogin : handleRegister}
                disabled={loading}
                className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black text-base disabled:opacity-60 active:scale-[0.98] transition-transform"
              >
                {loading ? '처리 중...' : mode === 'login' ? '로그인' : '가입하고 시작하기'}
              </button>
            </div>

            <div className="mt-4 bg-gray-100 rounded-2xl p-3">
              <p className="text-gray-500 text-xs leading-relaxed">
                ⚠️ 전화+PIN 로그인은 <b>웹/개발용</b>이에요. 앱인토스 배포본에서는
                토스 로그인으로만 접속할 수 있어요.
              </p>
            </div>

            {mode === 'login' && (
              <div className="mt-3 bg-blue-50 border border-blue-200 rounded-2xl p-4">
                <p className="text-blue-700 text-xs font-medium">테스트 계정</p>
                <p className="text-blue-600 text-xs mt-1">전화번호: 010-1234-5678 / PIN: 1234</p>
                <p className="text-blue-600 text-xs">전화번호: 010-2345-6789 / PIN: 2345</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
