'use client'
import Link from 'next/link'
import { MapPin, Star, ShoppingBag } from 'lucide-react'
import { DiscountBadge } from './discount-badge'

interface MarketCardProps {
  id: string
  name: string
  marketName: string
  category: string
  address: string
  rating: number
  orderCount: number
  hasDiscount: boolean
  maxDiscount: number
  isOpen: boolean
}

export function MarketCard(props: MarketCardProps) {
  const categoryEmoji: Record<string, string> = {
    반찬: '🍱',
    과일: '🍎',
    분식: '🍢',
    채소: '🥬',
    수산: '🐟',
    떡: '🍡',
    육류: '🥩',
    기타: '🛒',
  }

  return (
    <Link href={`/market?id=${props.id}`}>
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden active:scale-[0.98] transition-transform shadow-sm">
        <div className="h-36 bg-gradient-to-br from-orange-100 to-amber-50 flex items-center justify-center relative">
          <span className="text-6xl">{categoryEmoji[props.category] || '🛒'}</span>
          {props.hasDiscount && (
            <div className="absolute top-2 left-2">
              <DiscountBadge percent={props.maxDiscount} size="sm" />
            </div>
          )}
          {!props.isOpen && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="text-white font-bold text-sm">영업 종료</span>
            </div>
          )}
        </div>
        <div className="p-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-bold text-gray-900 text-sm">{props.name}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <MapPin size={11} className="text-gray-400" />
                <span className="text-gray-400 text-xs">{props.marketName}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <div className="flex items-center gap-0.5">
              <Star size={12} className="text-yellow-400 fill-yellow-400" />
              <span className="text-xs font-semibold text-gray-700">{props.rating || '신규'}</span>
            </div>
            <div className="flex items-center gap-0.5">
              <ShoppingBag size={12} className="text-gray-400" />
              <span className="text-xs text-gray-400">{props.orderCount.toLocaleString()}건</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
