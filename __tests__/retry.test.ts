import { describe, it, expect, vi, afterEach } from 'vitest'
import { withRetry, createRetryController } from '../core/upload/retry'
import { createDropupError } from '../core/types'

describe('withRetry', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('succeeds on first attempt', async () => {
    const fn = vi.fn().mockResolvedValue('success')

    const result = await withRetry(fn)

    expect(result).toBe('success')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('retries on failure and succeeds', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(createDropupError('Network error', 'NETWORK_ERROR'))
      .mockResolvedValue('success')

    const result = await withRetry(fn, {
      maxRetries: 3,
      initialDelay: 1,  // Use 1ms delay for fast tests
      jitter: 0
    })

    expect(result).toBe('success')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('exhausts retries and throws', async () => {
    const error = createDropupError('Network error', 'NETWORK_ERROR')
    const fn = vi.fn().mockRejectedValue(error)

    await expect(
      withRetry(fn, { maxRetries: 2, initialDelay: 1, jitter: 0 })
    ).rejects.toThrow('Network error')

    expect(fn).toHaveBeenCalledTimes(3) // Initial + 2 retries
  })

  it('does not retry non-retryable errors', async () => {
    const error = createDropupError('Invalid file', 'INVALID_FILE', {
      retryable: false,
    })
    const fn = vi.fn().mockRejectedValue(error)

    await expect(withRetry(fn, { maxRetries: 3 })).rejects.toThrow('Invalid file')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('retries on specific HTTP status codes', async () => {
    const error = createDropupError('Server error', 'UPLOAD_FAILED', {
      httpStatus: 503,
    })
    const fn = vi
      .fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValue('success')

    const result = await withRetry(fn, {
      maxRetries: 3,
      initialDelay: 1,
      jitter: 0,
      retryStatusCodes: [503],
    })

    expect(result).toBe('success')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('does not retry excluded status codes', async () => {
    const error = createDropupError('Client error', 'UPLOAD_FAILED', {
      httpStatus: 400,
    })
    const fn = vi.fn().mockRejectedValue(error)

    await expect(
      withRetry(fn, {
        maxRetries: 3,
        retryStatusCodes: [500, 502, 503]
      })
    ).rejects.toThrow('Client error')

    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('uses custom shouldRetry function', async () => {
    const error = createDropupError('Custom error', 'UPLOAD_FAILED')
    const fn = vi
      .fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValue('success')

    const shouldRetry = vi.fn().mockReturnValue(true)

    const result = await withRetry(fn, {
      maxRetries: 3,
      initialDelay: 1,
      jitter: 0,
      shouldRetry,
    })

    expect(result).toBe('success')
    expect(shouldRetry).toHaveBeenCalledWith(error, 1)
  })

  it('stops retrying when shouldRetry returns false', async () => {
    const error = createDropupError('Custom error', 'UPLOAD_FAILED')
    const fn = vi.fn().mockRejectedValue(error)
    const shouldRetry = vi.fn().mockReturnValue(false)

    await expect(
      withRetry(fn, {
        maxRetries: 3,
        shouldRetry,
      })
    ).rejects.toThrow('Custom error')

    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('retries NETWORK_ERROR by default', async () => {
    const error = createDropupError('Connection failed', 'NETWORK_ERROR')
    const fn = vi
      .fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValue('success')

    const result = await withRetry(fn, {
      maxRetries: 2,
      initialDelay: 1,
      jitter: 0,
    })

    expect(result).toBe('success')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('retries TIMEOUT by default', async () => {
    const error = createDropupError('Request timed out', 'TIMEOUT')
    const fn = vi
      .fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValue('success')

    const result = await withRetry(fn, {
      maxRetries: 2,
      initialDelay: 1,
      jitter: 0,
    })

    expect(result).toBe('success')
    expect(fn).toHaveBeenCalledTimes(2)
  })
})

describe('createRetryController', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('executes successfully', async () => {
    const controller = createRetryController()
    const fn = vi.fn().mockResolvedValue('success')

    const result = await controller.execute(fn)

    expect(result).toBe('success')
  })

  it('has cancel method', () => {
    const controller = createRetryController()
    expect(typeof controller.cancel).toBe('function')
  })

  it('can be reset for reuse', async () => {
    const controller = createRetryController()

    // First run - succeeds
    const fn1 = vi.fn().mockResolvedValue('first')
    const result1 = await controller.execute(fn1)
    expect(result1).toBe('first')

    // Second run - should work too
    controller.reset()
    const fn2 = vi.fn().mockResolvedValue('second')
    const result2 = await controller.execute(fn2)
    expect(result2).toBe('second')
  })

  it('retries failed attempts', async () => {
    const controller = createRetryController()
    const error = createDropupError('Temp error', 'NETWORK_ERROR')
    const fn = vi
      .fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValue('success')

    const result = await controller.execute(fn, {
      maxRetries: 2,
      initialDelay: 1,
      jitter: 0,
    })

    expect(result).toBe('success')
    expect(fn).toHaveBeenCalledTimes(2)
  })
})
