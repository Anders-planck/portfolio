import { APICallError, RetryError } from 'ai'
import { describe, expect, test } from 'vitest'

import { toProviderFailureReason } from './providerfailure'

function toApiError(statusCode: number) {
  return new APICallError({
    message: 'failed',
    url: 'https://api.anthropic.com',
    requestBodyValues: {},
    statusCode,
  })
}

describe('what went wrong with the model, in the owner’s terms', () => {
  test('429 is a rate limit', () => {
    expect(toProviderFailureReason(toApiError(429))).toBe('rate-limit')
  })

  test('408 and 504 are a timeout', () => {
    expect(toProviderFailureReason(toApiError(408))).toBe('timeout')
    expect(toProviderFailureReason(toApiError(504))).toBe('timeout')
  })

  test('a failure the SDK gave up retrying is named by its last attempt', () => {
    const error = new RetryError({
      message: 'Failed after 2 attempts',
      reason: 'maxRetriesExceeded',
      errors: [toApiError(429), toApiError(429)],
    })

    expect(toProviderFailureReason(error)).toBe('rate-limit')
  })

  test('a run the app stopped for taking too long is a timeout', () => {
    const error = new Error('The operation timed out')
    error.name = 'TimeoutError'

    expect(toProviderFailureReason(error)).toBe('timeout')
  })

  test('any other failure is the service being unavailable', () => {
    expect(toProviderFailureReason(toApiError(500))).toBe('unavailable')
    expect(toProviderFailureReason(new TypeError('fetch failed'))).toBe(
      'unavailable',
    )
    expect(toProviderFailureReason('boom')).toBe('unavailable')
  })
})
