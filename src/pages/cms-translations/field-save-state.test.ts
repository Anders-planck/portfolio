import { expect, test } from 'vitest'

import { toReviewState, toSaveMessage, toSaveState } from './field-save-state'

test('a save that was refused says why when it is the length', () => {
  expect(toSaveState({ kind: 'refused', reason: 'too-long' })).toEqual({
    kind: 'too-long',
  })
  expect(toSaveState({ kind: 'refused', reason: 'no-such-field' })).toEqual({
    kind: 'refused',
  })
})

test('a review that marked nothing says so, one that marked stays quiet', () => {
  expect(toReviewState({ kind: 'marked', marked: 0 })).toEqual({
    kind: 'nothing-to-mark',
  })
  expect(toSaveMessage(toReviewState({ kind: 'marked', marked: 1 }))).toBe('')
})
