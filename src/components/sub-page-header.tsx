'use client'
import { useRouter } from 'next/navigation'
import { BackButton } from './back-button'

// 약관/정책/문의 등 하위 페이지 공통 헤더. (토스 안에서는 BackButton 자동 숨김)
export function SubPageHeader({ title }: { title: string }) {
  const router = useRouter()
  return (
    <div className="bg-white px-4 pt-safe-top pb-4 sticky top-0 z-40 border-b border-gray-100">
      <div className="flex items-center gap-3">
        <BackButton onClick={() => router.back()} />
        <h1 className="text-lg font-bold">{title}</h1>
      </div>
    </div>
  )
}
