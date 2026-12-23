import { expect, test } from 'vitest'

import {
  EMPTY_PROFILE_CONTENT_FIELDS,
  EMPTY_PROFILE_FIELDS,
} from '../content/profile'
import type { Snapshot } from '../content/snapshot'
import { EMPTY_NOTE_CONTENT_FIELDS, EMPTY_NOTE_FIELDS } from '../notes/fields'
import { toDocumentTitle, toFixedTitle } from './title'

test('a note is named by its Italian title', () => {
  const note: Snapshot = {
    collection: 'note',
    key: 'abc12345',
    fields: EMPTY_NOTE_FIELDS,
    content: [
      { ...EMPTY_NOTE_CONTENT_FIELDS, locale: 'en', title: 'Title' },
      { ...EMPTY_NOTE_CONTENT_FIELDS, locale: 'it', title: 'Titolo' },
    ],
  }

  expect(toDocumentTitle(note)).toBe('Titolo')
})

test('a document with no Italian title says it has none, not its id', () => {
  const note: Snapshot = {
    collection: 'note',
    key: 'abc12345',
    fields: EMPTY_NOTE_FIELDS,
    content: [{ ...EMPTY_NOTE_CONTENT_FIELDS, locale: 'it', title: '' }],
  }

  expect(toDocumentTitle(note)).toBe('Nota senza titolo')
})

test('the Profile is named by the owner name', () => {
  const profile: Snapshot = {
    collection: 'profile',
    key: 'main',
    fields: { ...EMPTY_PROFILE_FIELDS, name: 'Anders Planck' },
    content: [{ ...EMPTY_PROFILE_CONTENT_FIELDS, locale: 'it' }],
  }

  expect(toDocumentTitle(profile)).toBe('Anders Planck')
})

test.each([
  ['page', 'home', 'Pagina · Home'],
  ['scene', 'home', 'Scena 3D'],
  ['appearance', 'site', 'Tema e animazioni'],
  ['siteSettings', 'site', 'Navigazione e SEO'],
] as const)(
  'the %s document the code names has the CMS’s name for it',
  (collection, key, name) => {
    expect(toFixedTitle(collection, key)).toBe(name)
  },
)
