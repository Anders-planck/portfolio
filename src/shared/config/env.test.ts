import { afterEach, expect, test, vi } from 'vitest'

import { readMediaOrigins, readSiteOriginSetting } from './env'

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

test('a media origin is read as it is', () => {
  vi.stubEnv('VITE_MEDIA_ORIGIN', 'https://media.example.com')

  expect(readMediaOrigins().publicOrigin).toBe('https://media.example.com')
})

test('a media origin left empty is undefined', () => {
  vi.stubEnv('VITE_MEDIA_UPLOAD_ORIGIN', '')

  expect(readMediaOrigins().uploadOrigin).toBeUndefined()
})

test('a media origin with a path fails loudly', () => {
  vi.stubEnv('VITE_MEDIA_ORIGIN', 'https://media.example.com/files')

  expect(() => readMediaOrigins()).toThrow(
    'VITE_MEDIA_ORIGIN must be a bare origin',
  )
})
