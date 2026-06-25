'use client'
import { useEffect, useState } from 'react'

// persist(zustand) 등 localStorage 의존 값으로 인한 하이드레이션 불일치 방지.
// 첫 렌더(서버 프리렌더와 동일)에는 false → 마운트 후 true.
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  return hydrated
}
