import { expect, test } from 'vitest'

import { toUpClasses } from './chapter-entrance'

test('each entry comes up later than the one before, up to the last delay', () => {
  expect(toUpClasses('cards', 0)).toContain('entrance-delay-120')
  expect(toUpClasses('cards', 1)).toContain('entrance-delay-220')
  expect(toUpClasses('cards', 9)).toContain('entrance-delay-220')
})
