import { expect, test } from 'vitest'

import { toValueLabel } from './to-value-label'

test('a choice has the name its editor gives it', () => {
  expect(toValueLabel('kind', 'personal')).toBe('Progetto mio')
  expect(toValueLabel('stage', 'development')).toBe('In sviluppo')
  expect(toValueLabel('topic', 'ai')).toBe('AI')
  expect(toValueLabel('isHidden', 'false')).toBe('No')
  expect(toValueLabel('chapters.3.isVisible', 'true')).toBe('Sì')
})

test('a free text that looks like a choice stays as written', () => {
  expect(toValueLabel('title', 'public')).toBe('public')
  expect(toValueLabel('body', 'ai')).toBe('ai')
  expect(toValueLabel('subtitle', 'true')).toBe('true')
})
