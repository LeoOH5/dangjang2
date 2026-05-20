import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface Props {
  percent: number
  size?: 'sm' | 'md' | 'lg'
  urgent?: boolean
}

export function DiscountBadge({ percent, size = 'md', urgent }: Props) {
  return (
    <span
      className={cn(
        'inline-flex items-center font-black rounded-md text-white',
        urgent ? 'bg-red-500 animate-pulse' : 'bg-orange-500',
        size === 'sm' && 'text-xs px-1.5 py-0.5',
        size === 'md' && 'text-sm px-2 py-0.5',
        size === 'lg' && 'text-xl px-3 py-1'
      )}
    >
      -{percent}%
    </span>
  )
}
