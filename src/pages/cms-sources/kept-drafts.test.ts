import { expect, test } from 'vitest'

import { isAnyTyped, NO_KEPT_DRAFTS } from './kept-drafts'
import { EMPTY_NEW_SOURCE_FORM } from './to-metric-definition-from-form'

const TODAY = '2026-12-22'
const EMPTY_COUNT = { value: null, countedOn: TODAY, evidence: '' } as const

test('nothing kept is nothing typed', () => {
  expect(isAnyTyped(NO_KEPT_DRAFTS, TODAY)).toBe(false)
})

test('empty or dropped counts and an empty form are nothing typed', () => {
  expect(
    isAnyTyped(
      {
        counts: { leco: EMPTY_COUNT, sdk: undefined },
        form: EMPTY_NEW_SOURCE_FORM,
      },
      TODAY,
    ),
  ).toBe(false)
})

test('one typed count is something typed', () => {
  expect(
    isAnyTyped(
      { counts: { leco: { ...EMPTY_COUNT, value: 760 } }, form: undefined },
      TODAY,
    ),
  ).toBe(true)
})

test('a filled form is something typed', () => {
  expect(
    isAnyTyped(
      { counts: {}, form: { ...EMPTY_NEW_SOURCE_FORM, key: 'nuova' } },
      TODAY,
    ),
  ).toBe(true)
})
