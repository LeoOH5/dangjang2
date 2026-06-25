import type { Metadata, Viewport } from 'next'
import './globals.css'
import { BottomNav } from '@/components/bottom-nav'
import { Toaster } from '@/components/ui/sonner'

export const metadata: Metadata = {
  title: '당장 - 전통시장 마감할인',
  description: '전통시장 마감할인 음식을 가장 빠르게',
  manifest: '/manifest.json',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover', // 노치/상태바 안전영역(env(safe-area-inset-*)) 활성화
  colorScheme: 'light', // 앱인토스: 라이트 테마만 허용
  themeColor: '#FF6B2B',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full">
        {children}
        <BottomNav />
        <Toaster richColors position="top-center" />
      </body>
    </html>
  )
}
