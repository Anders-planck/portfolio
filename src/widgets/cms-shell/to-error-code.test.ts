import { expect, test } from 'vitest'

import { toErrorCode } from './to-error-code'

test('the code is the backend’s request when there is one, else the error’s', () => {
  expect(
    toErrorCode(
      new Error(
        '[CONVEX Q(media:listMedia)] [Request ID: 7f3a2c91aa] Server Error',
      ),
    ),
  ).toBe('7f3a2c91aa')
  const code = toErrorCode(new Error('media is undefined'))
  expect(code).toMatch(/^[0-9a-f]{4}-[0-9a-f]{4}$/)
  expect(toErrorCode(new Error('media is undefined'))).toBe(code)
  expect(toErrorCode(new Error('another'))).not.toBe(code)
})
