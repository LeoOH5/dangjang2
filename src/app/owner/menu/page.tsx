'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, Check, X } from 'lucide-react'
import { BackButton } from '@/components/back-button'
import { useOwnerStore } from '@/lib/owner-store'
import { useHydrated } from '@/lib/use-hydrated'
import { MenuItem } from '@/lib/types'
import { formatPrice } from '@/lib/utils'
import { getMenuItems, addMenuItem, deleteMenuItem } from '@/lib/api'
import { toast } from 'sonner'

export default function OwnerMenuPage() {
  const router = useRouter()
  const { owner } = useOwnerStore()
  const hydrated = useHydrated()
  const [items, setItems] = useState<MenuItem[]>([])
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', originalPrice: '', description: '' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!hydrated) return
    if (!owner?.marketId) { router.replace('/owner'); return }
    loadItems()
  }, [owner, hydrated])

  async function loadItems() {
    const data = await getMenuItems(owner!.marketId!)
    setItems(data as MenuItem[])
  }

  async function handleAdd() {
    if (!form.name || !form.originalPrice) { toast.error('이름과 가격을 입력해주세요'); return }
    setSubmitting(true)
    await addMenuItem({ name: form.name, originalPrice: Number(form.originalPrice), description: form.description, marketId: owner!.marketId! })
    toast.success(`${form.name} 등록 완료!`)
    setForm({ name: '', originalPrice: '', description: '' })
    setAdding(false)
    setSubmitting(false)
    loadItems()
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`"${name}"을(를) 삭제할까요?`)) return
    await deleteMenuItem(id)
    toast.success('삭제했어요')
    loadItems()
  }

  if (!hydrated || !owner) return null

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      <div className="bg-white px-4 pt-safe-top pb-4 sticky top-0 z-40 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BackButton onClick={() => router.back()} />
            <h1 className="text-lg font-bold">메뉴 관리</h1>
          </div>
          <button
            onClick={() => setAdding(true)}
            className="flex items-center gap-1 bg-orange-500 text-white px-3 py-2 rounded-xl text-sm font-bold"
          >
            <Plus size={16} /> 추가
          </button>
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        {/* Add form */}
        {adding && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-3">
            <p className="font-bold text-orange-700">새 메뉴 추가</p>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="메뉴 이름 (예: 시금치나물)"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-orange-400 bg-white"
            />
            <input
              value={form.originalPrice}
              onChange={(e) => setForm((f) => ({ ...f, originalPrice: e.target.value.replace(/\D/g, '') }))}
              placeholder="정가 (원)"
              type="text"
              inputMode="numeric"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-orange-400 bg-white"
            />
            <input
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="메뉴 설명 (선택)"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-orange-400 bg-white"
            />
            <div className="flex gap-2">
              <button
                onClick={handleAdd}
                disabled={submitting}
                className="flex-1 bg-orange-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-1"
              >
                <Check size={16} /> 저장
              </button>
              <button
                onClick={() => { setAdding(false); setForm({ name: '', originalPrice: '', description: '' }) }}
                className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold flex items-center justify-center gap-1"
              >
                <X size={16} /> 취소
              </button>
            </div>
          </div>
        )}

        {items.length === 0 && !adding ? (
          <div className="text-center py-16 text-gray-600">
            <p className="text-4xl mb-2">🍽️</p>
            <p className="font-medium text-gray-500">등록된 메뉴가 없어요</p>
            <p className="text-sm mt-1">위의 추가 버튼을 눌러 메뉴를 등록하세요</p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-900">{item.name}</p>
                <p className="text-sm text-gray-500 mt-0.5">{item.description}</p>
                <p className="text-orange-500 font-bold text-sm mt-1">{formatPrice(item.originalPrice)}</p>
              </div>
              <button
                onClick={() => handleDelete(item.id, item.name)}
                className="p-2 text-gray-500 active:text-red-500 transition-colors"
              >
                <Trash2 size={20} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
