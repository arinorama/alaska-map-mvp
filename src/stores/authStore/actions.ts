import type { AuthStore, AuthActions } from './types'
import type { StateCreator } from 'zustand'

// Authentication actions
export const createAuthActions: StateCreator<AuthStore, [], [], AuthActions> = (set) => ({
  // Set user and update authentication state
  setUser: (user) => {
    set({
      user,
      isAuthenticated: user !== null,
    })
  },

  // Clear user and authentication state
  logout: () => {
    set({
      user: null,
      isAuthenticated: false,
    })
  },
})
