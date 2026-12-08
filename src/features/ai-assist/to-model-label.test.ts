import { expect, test } from 'vitest'

import { toModelLabel } from './to-model-label'

test('the vendor prefix is dropped from a model name', () => {
  expect(toModelLabel('claude-sonnet-5-5')).toBe('sonnet-5-5')
  expect(toModelLabel('other-model')).toBe('other-model')
})
