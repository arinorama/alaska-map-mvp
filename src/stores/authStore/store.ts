import { create } from 'zustand'
import { createAuthActions } from './actions'
import type { AuthStore } from './types'

// Authentication store
export const useAuthStore = create<AuthStore>((set, get, api) => ({
  // Initial state
  user: null,
  isAuthenticated: false,

  // Actions
  ...createAuthActions(set, get, api),
}))

export const useUser = () => useAuthStore((state) => state.user)
export const useIsAuthenticated = () => useAuthStore((state) => state.isAuthenticated)
