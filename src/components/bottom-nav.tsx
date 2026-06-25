'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Search, ShoppingCart, User } from 'lucide-react'
import { useCartStore } from '@/lib/cart-store'
import { useHydrated } from '@/lib/use-hydrated'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/', label: '홈', icon: Home },
  { href: '/search', label: '검색', icon: Search },
  { href: '/cart', label: '장바구니', icon: ShoppingCart },
  { href: '/mypage', label: '마이', icon: User },
]

export function BottomNav() {
  const pathname = usePathname()
  const hydrated = useHydrated()
  const totalCount = useCartStore((s) => s.totalCount())

  if (pathname.startsWith('/owner') || pathname === '/order') return null

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-100 safe-bottom">
      <div className="max-w-lg mx-auto flex">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex-1 flex flex-col items-center justify-center py-2.5 gap-1 relative',
                isActive ? 'text-orange-500' : 'text-gray-600'
              )}
            >
              <div className="relative">
                <Icon size={26} strokeWidth={isActive ? 2.5 : 2} />
                {href === '/cart' && hydrated && totalCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {totalCount}
                  </span>
                )}
              </div>
              <span className={cn('text-sm', isActive ? 'font-bold' : 'font-medium')}>
                {label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
