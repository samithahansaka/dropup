import type { RetryOptions, DropupError } from '../types'

const DEFAULT_RETRY_OPTIONS: Required<
  Omit<RetryOptions, 'shouldRetry'>
> = {
  maxRetries: 3,
  initialDelay: 1000,
  maxDelay: 30000,
  backoffMultiplier: 2,
  jitter: 0.1,
  retryStatusCodes: [408, 429, 500, 502, 503, 504],
}

/**
 * Execute a function with retry logic using exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const config = { ...DEFAULT_RETRY_OPTIONS, ...options }
  const {
    maxRetries,
    initialDelay,
    maxDelay,
    backoffMultiplier,
    jitter,
    retryStatusCodes,
    shouldRetry,
  } = config

  let lastError: Error | undefined
  let attempt = 0

  while (attempt <= maxRetries) {
    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      attempt++

      // Check if we've exhausted retries
      if (attempt > maxRetries) {
        break
      }

      // Check if error is retryable
      const isRetryable = checkRetryable(
        error as DropupError,
        attempt,
        retryStatusCodes,
        shouldRetry
      )

      if (!isRetryable) {
        throw error
      }

      // Calculate delay with exponential backoff and jitter
      const delay = calculateDelay(
        attempt,
        initialDelay,
        maxDelay,
        backoffMultiplier,
        jitter
      )

      // Wait before retrying
      await sleep(delay)
    }
  }

  // All retries exhausted, throw the last error
  throw lastError
}

/**
 * Check if an error should be retried
 */
function checkRetryable(
  error: DropupError,
  attempt: number,
  retryStatusCodes: number[],
  shouldRetry?: (error: DropupError, attempt: number) => boolean
): boolean {
  // Custom retry condition takes precedence
  if (shouldRetry) {
    return shouldRetry(error, attempt)
  }

  // Check if error is explicitly marked as retryable
  if (error.retryable !== undefined) {
    return error.retryable
  }

  // Check HTTP status code
  if (error.httpStatus && retryStatusCodes.includes(error.httpStatus)) {
    return true
  }

  // Retry network errors
  if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT') {
    return true
  }

  // Don't retry other errors by default
  return false
}

/**
 * Calculate delay with exponential backoff and jitter
 */
function calculateDelay(
  attempt: number,
  initialDelay: number,
  maxDelay: number,
  backoffMultiplier: number,
  jitter: number
): number {
  // Exponential backoff
  let delay = initialDelay * Math.pow(backoffMultiplier, attempt - 1)

  // Cap at max delay
  delay = Math.min(delay, maxDelay)

  // Add jitter
  if (jitter > 0) {
    const jitterAmount = delay * jitter
    const randomJitter = (Math.random() * 2 - 1) * jitterAmount
    delay = delay + randomJitter
  }

  return Math.round(delay)
}

/**
 * Sleep for a specified duration
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Create a retry wrapper that can be cancelled
 */
export function createRetryController() {
  let cancelled = false
  let timeoutId: ReturnType<typeof setTimeout> | null = null

  return {
    /**
     * Execute with retry, respecting cancellation
     */
    async execute<T>(
      fn: () => Promise<T>,
      options: RetryOptions = {}
    ): Promise<T> {
      const config = { ...DEFAULT_RETRY_OPTIONS, ...options }

      let lastError: Error | undefined
      let attempt = 0

      while (attempt <= config.maxRetries && !cancelled) {
        try {
          return await fn()
        } catch (error) {
          lastError = error as Error
          attempt++

          if (attempt > config.maxRetries || cancelled) {
            break
          }

          const isRetryable = checkRetryable(
            error as DropupError,
            attempt,
            config.retryStatusCodes,
            config.shouldRetry
          )

          if (!isRetryable) {
            throw error
          }

          const delay = calculateDelay(
            attempt,
            config.initialDelay,
            config.maxDelay,
            config.backoffMultiplier,
            config.jitter
          )

          // Cancellable sleep
          await new Promise<void>((resolve, reject) => {
            if (cancelled) {
              reject(new Error('Retry cancelled'))
              return
            }

            timeoutId = setTimeout(() => {
              timeoutId = null
              if (cancelled) {
                reject(new Error('Retry cancelled'))
              } else {
                resolve()
              }
            }, delay)
          })
        }
      }

      if (cancelled) {
        throw new Error('Retry cancelled')
      }

      throw lastError
    },

    /**
     * Cancel any pending retries
     */
    cancel() {
      cancelled = true
      if (timeoutId) {
        clearTimeout(timeoutId)
        timeoutId = null
      }
    },

    /**
     * Reset the controller for reuse
     */
    reset() {
      cancelled = false
      timeoutId = null
    },
  }
}
