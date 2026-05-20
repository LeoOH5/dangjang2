'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Store } from 'lucide-react'
import { useOwnerStore } from '@/lib/owner-store'
import { toast } from 'sonner'

export default function OwnerLoginPage() {
  const router = useRouter()
  const login = useOwnerStore((s) => s.login)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    if (!phone || !pin) { toast.error('전화번호와 PIN을 입력해주세요'); return }
    setLoading(true)
    const res = await fetch('/api/owner/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, pin }),
    })
    const data = await res.json()
    if (res.ok) {
      login(data.owner)
      router.replace('/owner')
    } else {
      toast.error(data.error || '로그인 실패')
    }
    setLoading(false)
  }

  async function handleRegister() {
    if (!name || !phone || !pin || pin.length !== 4) {
      toast.error('모든 항목을 올바르게 입력해주세요')
      return
    }
    setLoading(true)
    const res = await fetch('/api/owner/login', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, pin }),
    })
    const data = await res.json()
    if (res.ok) {
      login(data.owner)
      router.replace('/owner')
    } else {
      toast.error(data.error || '가입 실패')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white px-4 pt-12 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/')}><ArrowLeft size={22} className="text-gray-700" /></button>
          <h1 className="text-lg font-bold">사장님 로그인</h1>
        </div>
      </div>

      <div className="px-4 py-8">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-orange-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
            <Store size={40} className="text-orange-500" />
          </div>
          <h2 className="text-xl font-black text-gray-900">당장토스 사장님</h2>
          <p className="text-gray-400 text-sm mt-1">마감할인을 시작해보세요</p>
        </div>

        {/* Tab */}
        <div className="flex bg-gray-100 rounded-2xl p-1 mb-6">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                mode === m ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400'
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
            {mode === 'register' && <p className="text-xs text-gray-400 mt-1">숫자 4자리를 설정하세요</p>}
          </div>

          <button
            onClick={mode === 'login' ? handleLogin : handleRegister}
            disabled={loading}
            className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black text-base disabled:opacity-60 active:scale-[0.98] transition-transform"
          >
            {loading ? '처리 중...' : mode === 'login' ? '로그인' : '가입하고 시작하기'}
          </button>
        </div>

        {mode === 'login' && (
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-2xl p-4">
            <p className="text-blue-700 text-xs font-medium">테스트 계정</p>
            <p className="text-blue-600 text-xs mt-1">전화번호: 010-1234-5678 / PIN: 1234</p>
            <p className="text-blue-600 text-xs">전화번호: 010-2345-6789 / PIN: 2345</p>
          </div>
        )}
      </div>
    </div>
  )
}
