// Generic error handling utilities

import { logger } from '@/utils/logger'

// Rrror messages from various error types
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  if (typeof error === 'string') {
    return error
  }
  return 'An unknown error occurred'
}

// Retriable errors
const NETWORK_ERROR_KEYWORDS = [
  'network',
  'timeout',
  'connection',
  'fetch',
  'econnrefused',
  'enotfound',
  'etimedout',
] as const

// Non-retriable errors
const AUTH_ERROR_KEYWORDS = ['unauthorized', 'unauthenticated', 'forbidden', '401', '403'] as const

// Check if error is a retriable error
export function isNetworkError(error: unknown): boolean {
  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    return NETWORK_ERROR_KEYWORDS.some((keyword) => message.includes(keyword))
  }
  return false
}

// Check if error is a non-retriable error
export function isAuthError(error: unknown): boolean {
  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    return AUTH_ERROR_KEYWORDS.some((keyword) => message.includes(keyword))
  }
  if (error instanceof AppError) {
    const authCodes = ['AUTH_ERROR', 'UNAUTHORIZED'] as const
    return authCodes.includes(error.code as (typeof authCodes)[number])
  }
  return false
}

// Sleep utility for retry delays
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export interface RetryOptions {
  maxRetries?: number // Maximum number of retry attempts
  initialDelay?: number // Initial delay in ms
  maxDelay?: number // Maximum delay in ms
  backoffFactor?: number // Exponential backoff multiplier
  retryOnAuth?: boolean // Whether to retry auth errors
  shouldRetry?: (error: unknown, attempt: number) => boolean // Custom retry logic
}

// Retry wrapper for async operations
export async function withRetry<T>(
  fn: () => Promise<T>,
  context: string,
  options?: RetryOptions
): Promise<T> {
  const {
    maxRetries = 3,
    initialDelay = 100,
    maxDelay = 5000,
    backoffFactor = 2,
    retryOnAuth = false,
    shouldRetry,
  } = options || {}

  let lastError: unknown
  let delay = initialDelay

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error

      // Check if we should retry
      const isLastAttempt = attempt === maxRetries
      const isAuthErr = isAuthError(error)
      const isNetworkErr = isNetworkError(error)

      // Custom retry logic takes precedence
      const shouldRetryError = shouldRetry
        ? shouldRetry(error, attempt)
        : (isNetworkErr && !isAuthErr) || (isAuthErr && retryOnAuth)

      if (isLastAttempt || !shouldRetryError) {
        logger.error(context, `Operation failed after ${attempt + 1} attempt(s)`, error)
        throw error
      }

      // Log retry attempt
      logger.warn(context, `Attempt ${attempt + 1} failed, retrying in ${delay}ms...`, error)

      // Wait before retrying
      await sleep(delay)

      // Exponential backoff
      delay = Math.min(delay * backoffFactor, maxDelay)
    }
  }

  throw lastError
}

// Wrapper for async operations with consistent error handling
export async function withErrorHandling<T>(
  fn: () => Promise<T>,
  context: string,
  options?: {
    onError?: (error: unknown) => void
    rethrow?: boolean
    retry?: RetryOptions | boolean // Enable retry with options or default settings
  }
): Promise<T> {
  try {
    // If retry is enabled, use withRetry
    if (options?.retry) {
      const retryOptions = typeof options.retry === 'boolean' ? {} : options.retry
      return await withRetry(fn, context, retryOptions)
    }

    return await fn()
  } catch (error) {
    logger.error(context, 'Operation failed', error)

    if (options?.onError) {
      options.onError(error)
    }

    if (options?.rethrow !== false) {
      throw error
    }

    throw error
  }
}

// Wrapper for sync operations with error handling
export function withErrorHandlingSync<T>(
  fn: () => T,
  context: string,
  options?: {
    onError?: (error: unknown) => void
    rethrow?: boolean
    defaultValue?: T
  }
): T | undefined {
  try {
    return fn()
  } catch (error) {
    logger.error(context, 'Operation failed', error)

    if (options?.onError) {
      options.onError(error)
    }

    if (options?.rethrow) {
      throw error
    }

    return options?.defaultValue
  }
}

// Create a typed error with additional context
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public context?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'AppError'
  }
}
