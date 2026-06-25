'use client'
import { useEffect, useState } from 'react'
import { isInToss } from './toss-auth'

/** 토스 앱/샌드박스 안에서 실행 중인지. (최초 렌더는 false → 웹 기준) */
export function useInToss(): boolean {
  const [inToss, setInToss] = useState(false)
  useEffect(() => {
    let alive = true
    isInToss().then((v) => { if (alive) setInToss(v) })
    return () => { alive = false }
  }, [])
  return inToss
}
