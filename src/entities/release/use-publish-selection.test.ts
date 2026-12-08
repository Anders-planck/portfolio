import { expect, test } from 'vitest'

import { toRequestIdForSelection } from './use-publish-selection'

const SELECTION = [
  { collection: 'project' as const, key: 'sdk', revision: 3 },
  { collection: 'project' as const, key: 'expo', revision: 1 },
]

test('a first publish of a selection gets a new request id', () => {
  expect(
    toRequestIdForSelection(null, SELECTION, () => 'fresh').requestId,
  ).toBe('fresh')
})

test('the same selection sent again keeps the unconfirmed request id', () => {
  const first = toRequestIdForSelection(null, SELECTION, () => 'first')

  expect(toRequestIdForSelection(first, SELECTION, () => 'second')).toEqual(
    first,
  )
})

test('a selection that changed (a newer revision) is a new request', () => {
  const first = toRequestIdForSelection(null, SELECTION, () => 'first')
  const changed = SELECTION.map((entry) =>
    entry.key === 'sdk' ? { ...entry, revision: 4 } : entry,
  )

  expect(
    toRequestIdForSelection(first, changed, () => 'second').requestId,
  ).toBe('second')
})

test('the same selection with another note is a new request', () => {
  const first = toRequestIdForSelection(null, SELECTION, () => 'first', {
    note: 'uno',
  })

  expect(
    toRequestIdForSelection(first, SELECTION, () => 'second', { note: 'due' })
      .requestId,
  ).toBe('second')
})

test('the same selection, note and time sent again keeps the request id', () => {
  const options = { note: 'uno', scheduledAt: 1_800_000_000_000 }
  const first = toRequestIdForSelection(null, SELECTION, () => 'first', options)

  expect(
    toRequestIdForSelection(first, SELECTION, () => 'second', options)
      .requestId,
  ).toBe('first')
})
