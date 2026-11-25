import { expect, test } from 'vitest'

import { editableDraftQueryOptions } from './editable-draft-query-options'

const PAGE_DRAFT = {
  collection: 'page' as const,
  revision: 1,
  savedAt: 1,
  fields: { chapters: [] },
  content: { chapters: [] },
}

/** The narrowing the options hand React Query. */
function readSelect(collection: 'page' | 'scene') {
  const { select } = editableDraftQueryOptions(
    { collection, key: 'home' },
    'it',
  )
  if (select === undefined) {
    throw new Error('Expected the options to narrow the draft')
  }
  return select
}

test('the draft of the asked collection passes through', () => {
  const select = readSelect('page')
  expect(select(PAGE_DRAFT)).toBe(PAGE_DRAFT)
})

test('a draft of another collection is a broken answer and throws', () => {
  const select = readSelect('scene')
  expect(() => select(PAGE_DRAFT)).toThrow('Expected a scene draft')
})

test('the query names the document and the locale', () => {
  const { queryKey } = editableDraftQueryOptions(
    { collection: 'page', key: 'home' },
    'fr',
  )
  expect(JSON.stringify(queryKey)).toContain('"locale":"fr"')
})
