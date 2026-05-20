'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Tag, Trash2, Check, Clock } from 'lucide-react'
import { useOwnerStore } from '@/lib/owner-store'
import { MenuItem, Discount } from '@/lib/types'
import { formatPrice } from '@/lib/utils'
import { toast } from 'sonner'

const DISCOUNT_OPTIONS = [10, 20, 30, 40, 50]
const END_TIMES = ['17:00', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00']

interface EnrichedDiscount extends Discount {
  menuItem: MenuItem
}

export default function OwnerDiscountPage() {
  const router = useRouter()
  const { owner } = useOwnerStore()
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [discounts, setDiscounts] = useState<EnrichedDiscount[]>([])
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null)
  const [form, setForm] = useState({ discountPercent: 30, endTime: '19:00', quantity: 5 })

  useEffect(() => {
    if (!owner?.marketId) { router.replace('/owner'); return }
    loadData()
  }, [owner])

  async function loadData() {
    const [menuRes, discountRes] = await Promise.all([
      fetch(`/api/menu-items?marketId=${owner!.marketId}`),
      fetch(`/api/discounts?marketId=${owner!.marketId}`),
    ])
    const menuData = await menuRes.json()
    const discountData = await discountRes.json()
    setMenuItems(menuData)
    setDiscounts(discountData)
  }

  async function handleSave() {
    if (!selectedItem) { toast.error('메뉴를 선택해주세요'); return }
    await fetch('/api/discounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, menuItemId: selectedItem.id, marketId: owner!.marketId }),
    })
    toast.success(`${selectedItem.name} 할인 설정 완료!`)
    setSelectedItem(null)
    loadData()
  }

  async function handleDelete(id: string) {
    await fetch(`/api/discounts?id=${id}`, { method: 'DELETE' })
    toast.success('할인을 삭제했어요')
    loadData()
  }

  if (!owner) return null

  const discountedItemIds = new Set(discounts.map((d) => d.menuItemId))
  const availableItems = menuItems.filter((m) => !discountedItemIds.has(m.id))

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      <div className="bg-white px-4 pt-12 pb-4 sticky top-0 z-40 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()}><ArrowLeft size={22} className="text-gray-700" /></button>
          <h1 className="text-lg font-bold">할인 설정</h1>
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Active discounts */}
        {discounts.length > 0 && (
          <section>
            <h2 className="font-bold text-gray-900 mb-3">현재 진행 중인 할인</h2>
            <div className="space-y-2">
              {discounts.map((d) => (
                <div key={d.id} className="bg-white rounded-2xl border border-orange-200 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-gray-900">{d.menuItem?.name}</p>
                        <span className="bg-orange-500 text-white text-xs font-black px-2 py-0.5 rounded-full">
                          -{d.discountPercent}%
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatPrice(d.menuItem?.originalPrice)} → <span className="text-orange-500 font-bold">{formatPrice(d.discountedPrice)}</span>
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <div className="flex items-center gap-1">
                          <Clock size={12} className="text-gray-400" />
                          <span className="text-xs text-gray-400">{d.endTime} 마감</span>
                        </div>
                        <span className="text-xs text-gray-400">남은 수량: {d.quantity - d.soldCount}개</span>
                      </div>
                    </div>
                    <button onClick={() => handleDelete(d.id)} className="p-2 text-gray-300 active:text-red-500">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Add discount */}
        <section>
          <h2 className="font-bold text-gray-900 mb-3">새 할인 추가</h2>
          {availableItems.length === 0 ? (
            <div className="bg-gray-100 rounded-2xl p-6 text-center text-gray-400">
              <Tag size={32} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">할인 추가할 수 있는 메뉴가 없어요</p>
              <p className="text-xs mt-1">메뉴를 먼저 등록하거나 기존 할인을 삭제해주세요</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
              <div>
                <p className="text-sm font-bold text-gray-700 mb-2">메뉴 선택</p>
                <div className="space-y-2">
                  {availableItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setSelectedItem(item)}
                      className={`w-full px-4 py-3 rounded-xl text-left border transition-colors ${
                        selectedItem?.id === item.id
                          ? 'bg-orange-50 border-orange-400'
                          : 'border-gray-200'
                      }`}
                    >
                      <span className="font-medium text-gray-900">{item.name}</span>
                      <span className="text-gray-400 text-sm ml-2">{formatPrice(item.originalPrice)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-bold text-gray-700 mb-2">할인율</p>
                <div className="flex gap-2 flex-wrap">
                  {DISCOUNT_OPTIONS.map((pct) => (
                    <button
                      key={pct}
                      onClick={() => setForm((f) => ({ ...f, discountPercent: pct }))}
                      className={`px-4 py-2 rounded-xl font-bold text-sm border transition-colors ${
                        form.discountPercent === pct
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'border-gray-200 text-gray-700'
                      }`}
                    >
                      -{pct}%
                    </button>
                  ))}
                </div>
                {selectedItem && (
                  <p className="text-xs text-orange-500 mt-2 font-medium">
                    {formatPrice(selectedItem.originalPrice)} → {formatPrice(Math.round(selectedItem.originalPrice * (1 - form.discountPercent / 100)))}
                  </p>
                )}
              </div>

              <div>
                <p className="text-sm font-bold text-gray-700 mb-2">마감 시간</p>
                <div className="flex flex-wrap gap-2">
                  {END_TIMES.map((t) => (
                    <button
                      key={t}
                      onClick={() => setForm((f) => ({ ...f, endTime: t }))}
                      className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                        form.endTime === t
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'border-gray-200 text-gray-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-bold text-gray-700 mb-2">할인 수량</p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setForm((f) => ({ ...f, quantity: Math.max(1, f.quantity - 1) }))}
                    className="w-10 h-10 border border-gray-300 rounded-full flex items-center justify-center text-lg font-bold"
                  >
                    −
                  </button>
                  <span className="text-2xl font-black text-gray-900 w-12 text-center">{form.quantity}</span>
                  <button
                    onClick={() => setForm((f) => ({ ...f, quantity: f.quantity + 1 }))}
                    className="w-10 h-10 bg-orange-500 text-white rounded-full flex items-center justify-center text-lg font-bold"
                  >
                    +
                  </button>
                  <span className="text-sm text-gray-400">개</span>
                </div>
              </div>

              <button
                onClick={handleSave}
                disabled={!selectedItem}
                className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black text-base disabled:opacity-40 flex items-center justify-center gap-2"
              >
                <Check size={20} /> 할인 설정 완료
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
