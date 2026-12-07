import { expect, test } from 'vitest'

import { isOfCollection } from './is-of-collection'

type Document = { collection: 'profile'; name: string } | { collection: 'page' }

test('a document of the asked collection is narrowed to it', () => {
  const documents: Document[] = [
    { collection: 'page' },
    { collection: 'profile', name: 'Anders' },
  ]
  const profiles = documents.filter((document) =>
    isOfCollection(document, 'profile'),
  )
  expect(profiles.map((profile) => profile.name)).toEqual(['Anders'])
})
