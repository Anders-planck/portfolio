import { expect, test } from 'vitest'

import { toDraftEditFromMilestoneEdit } from './milestone-draft'

test('a dates-and-face edit is saved as shared fields, whatever the locale', () => {
  expect(
    toDraftEditFromMilestoneEdit('a-cube', { fields: { faceNumber: 3 } }, 'fr'),
  ).toEqual({
    collection: 'milestone',
    key: 'a-cube',
    fields: { faceNumber: 3 },
  })
})

test('a copy edit is saved for the locale on screen only', () => {
  expect(
    toDraftEditFromMilestoneEdit('a-cube', { content: { note: 'Ciao' } }, 'en'),
  ).toEqual({
    collection: 'milestone',
    key: 'a-cube',
    localeEdit: { locale: 'en', content: { note: 'Ciao' } },
  })
})

test('an edit of both parts keeps both', () => {
  expect(
    toDraftEditFromMilestoneEdit(
      'unife',
      { fields: { endedOn: null }, content: { tags: ['TypeScript'] } },
      'it',
    ),
  ).toEqual({
    collection: 'milestone',
    key: 'unife',
    fields: { endedOn: null },
    localeEdit: { locale: 'it', content: { tags: ['TypeScript'] } },
  })
})
