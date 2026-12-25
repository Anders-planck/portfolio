import { expect, test } from 'vitest'

import { toHeldCopies, toSavedCopyEdit } from './held-labels'

const LONG = 'Lavori scelti, dal 2019 a oggi'

test('a label past the limit is held, the other chapters’ held labels stay', () => {
  expect(
    toHeldCopies({ ai: { eyebrow: LONG } }, 'lavori', { indexLabel: LONG }, 24),
  ).toEqual({ ai: { eyebrow: LONG }, lavori: { indexLabel: LONG } })
})

test('a label back within the limit is let go, and its chapter with it', () => {
  expect(
    toHeldCopies(
      { lavori: { indexLabel: LONG } },
      'lavori',
      { indexLabel: 'Lavori' },
      24,
    ),
  ).toEqual({})
})

test('an edit to another field keeps the chapter’s held label', () => {
  expect(
    toHeldCopies(
      { lavori: { eyebrow: LONG } },
      'lavori',
      { title: 'Lastre' },
      24,
    ),
  ).toEqual({ lavori: { eyebrow: LONG } })
})

test('what is held is left out of what is saved', () => {
  expect(
    toSavedCopyEdit({ eyebrow: LONG, title: 'Lastre' }, { eyebrow: LONG }),
  ).toEqual({ title: 'Lastre' })
  expect(toSavedCopyEdit({ title: 'Lastre' }, undefined)).toEqual({
    title: 'Lastre',
  })
})
