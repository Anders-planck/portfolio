import { APICallError, RetryError } from 'ai'

import type { SuggestionFailure } from './tables'

/**
 * Names a failure of the model call the way the CMS words it (pure). The
 * error is untrusted data from a library: it is only read for its status.
 */

export type ProviderReason = Extract<
  SuggestionFailure,
  { kind: 'provider' }
>['reason']

const TIMEOUT_STATUSES = [408, 504]
const RATE_LIMIT_STATUS = 429

export function toProviderFailureReason(error: unknown): ProviderReason {
  if (RetryError.isInstance(error)) {
    return toProviderFailureReason(error.lastError)
  }
  if (APICallError.isInstance(error)) {
    if (error.statusCode === RATE_LIMIT_STATUS) {
      return 'rate-limit'
    }
    if (
      error.statusCode !== undefined &&
      TIMEOUT_STATUSES.includes(error.statusCode)
    ) {
      return 'timeout'
    }
    return 'unavailable'
  }
  return error instanceof Error && error.name === 'TimeoutError'
    ? 'timeout'
    : 'unavailable'
}
