import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  withRetry,
  withErrorHandling,
  isNetworkError,
  isAuthError,
  getErrorMessage,
} from '@/utils/errorHandler'

describe('Error Handler - Retry Mechanism', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('isNetworkError', () => {
    it('should identify network errors', () => {
      expect(isNetworkError(new Error('Network request failed'))).toBe(true)
      expect(isNetworkError(new Error('Connection timeout'))).toBe(true)
      expect(isNetworkError(new Error('fetch failed'))).toBe(true)
      expect(isNetworkError(new Error('ECONNREFUSED'))).toBe(true)
      expect(isNetworkError(new Error('ETIMEDOUT'))).toBe(true)
      expect(isNetworkError(new Error('ENOTFOUND: dns lookup failed'))).toBe(true)
    })

    it('should not identify non-network errors', () => {
      expect(isNetworkError(new Error('Validation failed'))).toBe(false)
      expect(isNetworkError(new Error('Not found'))).toBe(false)
      expect(isNetworkError('string error')).toBe(false)
      expect(isNetworkError(null)).toBe(false)
      expect(isNetworkError(undefined)).toBe(false)
    })

    it('should be case insensitive', () => {
      expect(isNetworkError(new Error('NETWORK ERROR'))).toBe(true)
      expect(isNetworkError(new Error('Timeout occurred'))).toBe(true)
      expect(isNetworkError(new Error('CONNECTION FAILED'))).toBe(true)
    })
  })

  describe('isAuthError', () => {
    it('should identify auth errors', () => {
      expect(isAuthError(new Error('Unauthorized'))).toBe(true)
      expect(isAuthError(new Error('Unauthenticated'))).toBe(true)
      expect(isAuthError(new Error('403 Forbidden'))).toBe(true)
      expect(isAuthError(new Error('401 error'))).toBe(true)
    })

    it('should not identify non-auth errors', () => {
      expect(isAuthError(new Error('Network failed'))).toBe(false)
      expect(isAuthError(new Error('Not found'))).toBe(false)
      expect(isAuthError(null)).toBe(false)
      expect(isAuthError(undefined)).toBe(false)
    })

    it('should be case insensitive', () => {
      expect(isAuthError(new Error('UNAUTHORIZED'))).toBe(true)
      expect(isAuthError(new Error('Forbidden access'))).toBe(true)
      expect(isAuthError(new Error('User unauthenticated'))).toBe(true)
    })
  })

  describe('getErrorMessage', () => {
    it('should extract error message from Error objects', () => {
      expect(getErrorMessage(new Error('Test error'))).toBe('Test error')
    })

    it('should handle string errors', () => {
      expect(getErrorMessage('String error')).toBe('String error')
    })

    it('should handle unknown errors', () => {
      expect(getErrorMessage({ unknown: 'object' })).toBe('An unknown error occurred')
      expect(getErrorMessage(null)).toBe('An unknown error occurred')
    })
  })

  describe('withRetry', () => {
    it('should succeed on first attempt', async () => {
      const fn = vi.fn().mockResolvedValue('success')
      
      const result = await withRetry(fn, 'test')
      
      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('should retry network errors up to 3 times', async () => {
      const fn = vi.fn()
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce('success')
      
      const result = await withRetry(fn, 'test')
      
      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(3)
    })

    it('should fail after max retries exhausted', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Network timeout'))
      
      await expect(withRetry(fn, 'test', { maxRetries: 2 }))
        .rejects.toThrow('Network timeout')
      
      expect(fn).toHaveBeenCalledTimes(3) // Initial + 2 retries
    })

    it('should not retry auth errors by default', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Unauthorized'))
      
      await expect(withRetry(fn, 'test'))
        .rejects.toThrow('Unauthorized')
      
      expect(fn).toHaveBeenCalledTimes(1) // No retries
    })

    it('should use exponential backoff', async () => {
      const fn = vi.fn()
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce('success')

      const startTime = Date.now()
      await withRetry(fn, 'test', { 
        initialDelay: 10, 
        backoffFactor: 2 
      })
      const duration = Date.now() - startTime

      // Should wait: 10ms + 20ms = 30ms minimum
      expect(duration).toBeGreaterThanOrEqual(25)
      expect(fn).toHaveBeenCalledTimes(3)
    })

    it('should respect maxDelay', async () => {
      const fn = vi.fn()
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce('success')

      await withRetry(fn, 'test', { 
        initialDelay: 100, 
        backoffFactor: 10,
        maxDelay: 150 
      })

      expect(fn).toHaveBeenCalledTimes(3)
    })

    it('should use custom shouldRetry logic', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Custom error'))
      
      // Custom logic: only retry on first attempt
      const shouldRetry = (_error: unknown, attempt: number) => attempt === 0

      await expect(
        withRetry(fn, 'test', { shouldRetry, maxRetries: 3 })
      ).rejects.toThrow('Custom error')
      
      expect(fn).toHaveBeenCalledTimes(2) // Initial + 1 retry
    })

    it('should retry auth errors when retryOnAuth is true', async () => {
      const fn = vi.fn()
        .mockRejectedValueOnce(new Error('Unauthorized'))
        .mockResolvedValueOnce('success')
      
      const result = await withRetry(fn, 'test', { retryOnAuth: true })
      
      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(2)
    })
  })

  describe('withErrorHandling with retry', () => {
    it('should enable retry when retry option is true', async () => {
      const fn = vi.fn()
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce('success')
      
      const result = await withErrorHandling(fn, 'test', { retry: true })
      
      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(2)
    })

    it('should use custom retry options', async () => {
      const fn = vi.fn()
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce('success')
      
      const result = await withErrorHandling(fn, 'test', { 
        retry: { maxRetries: 1, initialDelay: 10 }
      })
      
      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(2)
    })

    it('should work without retry when retry is not specified', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Network error'))
      
      await expect(withErrorHandling(fn, 'test'))
        .rejects.toThrow('Network error')
      
      expect(fn).toHaveBeenCalledTimes(1) // No retry
    })

    it('should call onError callback', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Test error'))
      const onError = vi.fn()
      
      await expect(
        withErrorHandling(fn, 'test', { onError, retry: { maxRetries: 0 } })
      ).rejects.toThrow('Test error')
      
      expect(onError).toHaveBeenCalledWith(expect.any(Error))
    })
  })

  describe('Integration with realistic scenarios', () => {
    it('should handle transient network failures', async () => {
      let attempts = 0
      const flakeyAPI = vi.fn(async () => {
        attempts++
        if (attempts < 3) {
          throw new Error('Connection timeout')
        }
        return { data: 'success' }
      })
      
      const result = await withRetry(flakeyAPI, 'API.fetch')
      
      expect(result).toEqual({ data: 'success' })
      expect(attempts).toBe(3)
    })

    it('should not waste retries on permanent failures', async () => {
      const permanentError = vi.fn().mockRejectedValue(new Error('Resource not found'))
      
      await expect(withRetry(permanentError, 'API.fetch'))
        .rejects.toThrow('Resource not found')
      
      expect(permanentError).toHaveBeenCalledTimes(1) // No retry for non-network errors
    })

    it('should handle mixed error types', async () => {
      const fn = vi.fn()
        .mockRejectedValueOnce(new Error('Network timeout')) // Should retry
        .mockRejectedValueOnce(new Error('Unauthorized')) // Should not retry
      
      await expect(withRetry(fn, 'test'))
        .rejects.toThrow('Unauthorized')
      
      expect(fn).toHaveBeenCalledTimes(2) // Retry after network, stop at auth
    })
  })
})

