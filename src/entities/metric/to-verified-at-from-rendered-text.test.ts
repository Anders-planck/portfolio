import { expect, test } from 'vitest'

import { toVerifiedAtFromRenderedText } from './to-verified-at-from-rendered-text'

test('a line of figures is as fresh as its oldest figure', () => {
  expect(
    toVerifiedAtFromRenderedText([
      { kind: 'metric', key: 'a', text: '1', verifiedAt: 50 },
      { kind: 'text', text: ' · ' },
      { kind: 'metric', key: 'b', text: '2', verifiedAt: 20 },
    ]),
  ).toBe(20)
})

test('plain text and unavailable figures carry no date', () => {
  expect(
    toVerifiedAtFromRenderedText([
      { kind: 'text', text: 'FSRS' },
      { kind: 'unavailable', key: 'x' },
    ]),
  ).toBeNull()
})
