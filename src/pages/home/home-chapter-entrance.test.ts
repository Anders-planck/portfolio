import { expect, test } from 'vitest'

import { toEntryDelayClass } from './home-chapter-entrance'

test('each entry comes a beat after the one before', () => {
  expect(toEntryDelayClass(0)).toBe('delay-180')
  expect(toEntryDelayClass(1)).toBe('delay-270')
})

test('entries past the last beat keep the last delay', () => {
  expect(toEntryDelayClass(4)).toBe('delay-540')
  expect(toEntryDelayClass(40)).toBe('delay-540')
})
