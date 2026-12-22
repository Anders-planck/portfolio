import { expect, test } from 'vitest'

import { toChapterShortName } from './to-chapter-short-name'

test('the index label names the chapter, else its eyebrow', () => {
  const eyebrow = 'Lavori selezionati'
  expect(toChapterShortName({ eyebrow, indexLabel: 'Lavori' })).toBe('Lavori')
  expect(toChapterShortName({ eyebrow, indexLabel: '' })).toBe(eyebrow)
  expect(toChapterShortName({ eyebrow })).toBe(eyebrow)
})
