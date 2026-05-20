import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(price: number): string {
  return price.toLocaleString('ko-KR') + '원'
}

export function generateTicketNumber(): string {
  const letters = 'ABCDEFGH'
  const letter = letters[Math.floor(Math.random() * letters.length)]
  const number = String(Math.floor(Math.random() * 100)).padStart(3, '0')
  return `${letter}-${number}`
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}

export function getTimeRemaining(endTime: string): string {
  const now = new Date()
  const [h, m] = endTime.split(':').map(Number)
  const end = new Date()
  end.setHours(h, m, 0, 0)
  const diff = end.getTime() - now.getTime()
  if (diff <= 0) return '마감'
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}분 남음`
  const hours = Math.floor(mins / 60)
  const rem = mins % 60
  return rem > 0 ? `${hours}시간 ${rem}분 남음` : `${hours}시간 남음`
}

export function isUrgent(endTime: string): boolean {
  const now = new Date()
  const [h, m] = endTime.split(':').map(Number)
  const end = new Date()
  end.setHours(h, m, 0, 0)
  const diff = end.getTime() - now.getTime()
  return diff > 0 && diff <= 30 * 60 * 1000
}
