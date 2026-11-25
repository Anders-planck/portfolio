import { expect, test } from 'vitest'

import { toPlainTextFromRenderedText } from './to-plain-text-from-rendered-text'

test('figures stand in their references and plain text stays as it is', () => {
  expect(
    toPlainTextFromRenderedText(
      [
        { kind: 'metric', key: 'downloads', text: '8.489', verifiedAt: 1 },
        { kind: 'text', text: ' download' },
      ],
      'n/d',
    ),
  ).toBe('8.489 download')
})

test('a figure with no verified reading shows the unavailable label, not a number', () => {
  expect(
    toPlainTextFromRenderedText(
      [
        { kind: 'unavailable', key: 'commits' },
        { kind: 'text', text: ' commit' },
      ],
      'n/d',
    ),
  ).toBe('n/d commit')
})
