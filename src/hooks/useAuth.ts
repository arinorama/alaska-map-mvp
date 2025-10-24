// Authentication hook using Google OAuth

import { useGoogleLogin } from '@react-oauth/google'
import { useCallback, useEffect } from 'react'
import { useAuthStore, useUIStore } from '@/stores'
import { logger } from '@/utils/logger'
import { createMockUser, createMockToken } from '@/utils/mockData'

export function useAuth() {
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const setUser = useAuthStore((state) => state.setUser)
  const setError = useUIStore((state) => state.setError)

  // Google OAuth login with auth-code flow
  const login = useGoogleLogin({
    flow: 'auth-code',
    onSuccess: (_codeResponse) => {
      logger.info('Auth', 'Received authorization code')

      try {
        // For development: Mock user creation
        const mockUser = createMockUser()
        const mockToken = createMockToken()

        // Store auth state
        setUser(mockUser)
        localStorage.setItem('authToken', mockToken)

        logger.info('Auth', 'Login successful')
      } catch (error) {
        logger.error('Auth', 'Login error', error)
        setError('Authentication failed. Please try again.')
      }
    },
    onError: (errorResponse) => {
      logger.error('Auth', 'OAuth error', errorResponse)
      setError(`Authentication error: ${errorResponse.error}`)
    },
    scope: 'openid profile email',
  })

  // Logout and clear auth state
  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem('authToken')
    logger.info('Auth', 'Logged out')
  }, [setUser])

  // Restore auth state from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken')

    if (token && !user) {
      const mockUser = createMockUser()
      setUser(mockUser)
      logger.info('Auth', 'Restored session from localStorage')
    }
  }, [user, setUser])

  return {
    user,
    isAuthenticated,
    login,
    logout,
  }
}
