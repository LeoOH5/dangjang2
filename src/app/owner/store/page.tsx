'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check } from 'lucide-react'
import { useOwnerStore } from '@/lib/owner-store'
import { Market } from '@/lib/types'
import { toast } from 'sonner'

const CATEGORIES = ['반찬', '과일', '분식', '채소', '수산', '떡', '육류', '기타']
const MARKETS = ['광장시장', '남대문시장', '통인시장', '노량진시장', '망원시장', '경동시장', '중앙시장', '기타']

export default function OwnerStorePage() {
  const router = useRouter()
  const { owner, login } = useOwnerStore()
  const [market, setMarket] = useState<Market | null>(null)
  const [form, setForm] = useState({
    name: '',
    marketName: '',
    category: '',
    address: '',
    phone: '',
    description: '',
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!owner) { router.replace('/owner/login'); return }
    if (owner.marketId) {
      fetch(`/api/markets/${owner.marketId}`)
        .then((r) => r.json())
        .then((data) => {
          setMarket(data.market)
          setForm({
            name: data.market.name,
            marketName: data.market.marketName,
            category: data.market.category,
            address: data.market.address,
            phone: data.market.phone,
            description: data.market.description,
          })
        })
    } else {
      setForm((f) => ({ ...f, phone: owner.phone }))
    }
  }, [owner])

  function update(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit() {
    if (!form.name || !form.marketName || !form.category || !form.address || !form.phone) {
      toast.error('필수 항목을 모두 입력해주세요')
      return
    }
    setLoading(true)
    if (market) {
      await fetch(`/api/markets/${market.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      toast.success('가게 정보를 수정했어요!')
    } else {
      const res = await fetch('/api/markets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, ownerId: owner!.id }),
      })
      if (res.ok) {
        const db = await fetch(`/api/markets`).then((r) => r.json())
        const newMarket = db.find((m: Market) => m.ownerId === owner!.id)
        if (newMarket && owner) {
          login({ ...owner, marketId: newMarket.id })
        }
        toast.success('가게를 등록했어요! 🎉')
        router.replace('/owner')
        return
      }
    }
    setLoading(false)
    router.replace('/owner')
  }

  if (!owner) return null

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      <div className="bg-white px-4 pt-12 pb-4 sticky top-0 z-40 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()}><ArrowLeft size={22} className="text-gray-700" /></button>
          <h1 className="text-lg font-bold">{market ? '가게 정보 수정' : '가게 등록'}</h1>
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
          <Field label="가게 이름 *" value={form.name} onChange={(v) => update('name', v)} placeholder="예) 할매손 반찬가게" />

          <div>
            <label className="text-sm font-bold text-gray-700 block mb-2">전통시장 선택 *</label>
            <div className="flex flex-wrap gap-2">
              {MARKETS.map((m) => (
                <button
                  key={m}
                  onClick={() => update('marketName', m)}
                  className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                    form.marketName === m ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-bold text-gray-700 block mb-2">카테고리 *</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => update('category', cat)}
                  className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                    form.category === cat ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <Field label="주소 *" value={form.address} onChange={(v) => update('address', v)} placeholder="예) 서울 종로구 창경궁로 88" />
          <Field label="전화번호 *" value={form.phone} onChange={(v) => update('phone', v)} placeholder="010-0000-0000" type="tel" />
          <Field label="가게 소개 (선택)" value={form.description} onChange={(v) => update('description', v)} placeholder="가게를 소개해주세요" multiline />
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black text-base disabled:opacity-60 flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <Check size={20} />
          {loading ? '저장 중...' : market ? '수정 완료' : '가게 등록 완료'}
        </button>
      </div>
    </div>
  )
}

function Field({
  label, value, onChange, placeholder, type = 'text', multiline,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; multiline?: boolean
}) {
  return (
    <div>
      <label className="text-sm font-bold text-gray-700 block mb-2">{label}</label>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-orange-400 resize-none"
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-orange-400"
        />
      )}
    </div>
  )
}
