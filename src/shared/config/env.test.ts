import { afterEach, expect, test, vi } from 'vitest'

import { readSiteOriginSetting } from './env'

afterEach(() => {
  vi.unstubAllEnvs()
})

test('the production origin is read as it is', () => {
  vi.stubEnv('SITE_ORIGIN', 'https://planck-anders.com')

  expect(readSiteOriginSetting()).toBe('https://planck-anders.com')
})

test('unset or empty means no production origin yet', () => {
  vi.stubEnv('SITE_ORIGIN', '')

  expect(readSiteOriginSetting()).toBeUndefined()
})

test.each([
  'https://planck-anders.com/',
  'https://planck-anders.com/it',
  'planck-anders.com',
])('%s is not a bare origin and fails loudly', (value) => {
  vi.stubEnv('SITE_ORIGIN', value)

  expect(() => readSiteOriginSetting()).toThrow(
    'SITE_ORIGIN must be a bare origin',
  )
})
