'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Owner } from './types'

interface OwnerStore {
  owner: Owner | null
  login: (owner: Owner) => void
  logout: () => void
}

export const useOwnerStore = create<OwnerStore>()(
  persist(
    (set) => ({
      owner: null,
      login: (owner) => set({ owner }),
      logout: () => set({ owner: null }),
    }),
    { name: 'dangjangtoss-owner' }
  )
)
