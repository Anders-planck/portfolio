import { expect, test } from 'vitest'

import { toContentLabel, toTranslationCell } from './to-translation-cell'

const TALLY = { total: 4, missing: 0, toReview: 0, stale: 0, reviewed: 0 }

test('a document with nothing written in Italian has no cell state', () => {
  expect(toTranslationCell({ ...TALLY, total: 0 }).state).toBe('none')
})

test('everything missing says missing, part missing says how many', () => {
  expect(toTranslationCell({ ...TALLY, missing: 4 })).toEqual({
    state: 'missing',
    label: 'manca',
  })
  expect(toTranslationCell({ ...TALLY, missing: 1, reviewed: 3 })).toEqual({
    state: 'missing',
    label: 'mancano 1',
  })
})

test('stale outranks to review, which outranks reviewed', () => {
  expect(
    toTranslationCell({ ...TALLY, stale: 1, toReview: 1, reviewed: 2 }).state,
  ).toBe('stale')
  expect(toTranslationCell({ ...TALLY, toReview: 2, reviewed: 2 }).state).toBe(
    'to-review',
  )
  expect(toTranslationCell({ ...TALLY, reviewed: 4 }).state).toBe('reviewed')
})

test('a project, note or step is named by its Italian title, the rest by their kind', () => {
  expect(toContentLabel({ collection: 'project', title: 'Bussola' })).toBe(
    'Progetto · Bussola',
  )
  expect(toContentLabel({ collection: 'note', title: null })).toBe(
    'Nota · senza titolo',
  )
  expect(toContentLabel({ collection: 'profile', title: null })).toBe(
    'Profilo e percorso',
  )
})
