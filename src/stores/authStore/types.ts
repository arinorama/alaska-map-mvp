import type { User } from '@/types/marker'

// Authentication store state
export interface AuthState {
  user: User | null
  isAuthenticated: boolean
}

// Authentication store actions
export interface AuthActions {
  setUser: (user: User | null) => void
  logout: () => void
}

export type AuthStore = AuthState & AuthActions
