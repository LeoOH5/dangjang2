'use client'
import { ArrowLeft } from 'lucide-react'
import { useInToss } from '@/lib/use-in-toss'

// 커스텀 뒤로가기 버튼.
// 앱인토스는 SDK가 상단 내비게이션 바(뒤로가기 포함)를 자동 제공하므로,
// 토스 안에서는 중복 방지를 위해 렌더링하지 않는다. (웹/개발에서는 그대로 노출)
export function BackButton({
  onClick,
  className = '',
  iconSize = 22,
  iconClassName = 'text-gray-700',
}: {
  onClick: () => void
  className?: string
  iconSize?: number
  iconClassName?: string
}) {
  const inToss = useInToss()
  if (inToss) return null
  return (
    <button onClick={onClick} aria-label="뒤로 가기" className={className}>
      <ArrowLeft size={iconSize} className={iconClassName} />
    </button>
  )
}
