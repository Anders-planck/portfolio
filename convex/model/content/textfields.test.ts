import { expect, test } from 'vitest'

import { EMPTY_NOTE_CONTENT_FIELDS, EMPTY_NOTE_FIELDS } from '../notes/fields'
import { EMPTY_PROFILE_CONTENT_FIELDS, EMPTY_PROFILE_FIELDS } from './profile'
import type { Snapshot } from './snapshot'
import { toTextFieldsFromSnapshot } from './textfields'

test('shared fields have no locale, localized ones carry theirs', () => {
  const snapshot: Snapshot = {
    collection: 'note',
    key: 'a-note',
    fields: { ...EMPTY_NOTE_FIELDS, slug: 'a-slug' },
    content: [
      { ...EMPTY_NOTE_CONTENT_FIELDS, locale: 'it', title: 'Titolo' },
      { ...EMPTY_NOTE_CONTENT_FIELDS, locale: 'en', title: 'Title' },
    ],
  }

  const texts = toTextFieldsFromSnapshot(snapshot)

  expect(texts).toContainEqual({ field: 'slug', locale: null, text: 'a-slug' })
  expect(texts).toContainEqual({ field: 'title', locale: 'it', text: 'Titolo' })
  expect(texts).toContainEqual({ field: 'title', locale: 'en', text: 'Title' })
})

test('nested values are read by path, arrays by position, non-strings skipped', () => {
  const snapshot: Snapshot = {
    collection: 'profile',
    key: 'main',
    fields: {
      ...EMPTY_PROFILE_FIELDS,
      links: [{ label: 'Site', href: 'https://example.test/a' }],
      cvMediaId: null,
    },
    content: [{ ...EMPTY_PROFILE_CONTENT_FIELDS, locale: 'en' }],
  }

  const texts = toTextFieldsFromSnapshot(snapshot)

  expect(texts).toContainEqual({
    field: 'links.0.href',
    locale: null,
    text: 'https://example.test/a',
  })
  expect(texts.map(({ field }) => field)).not.toContain('cvMediaId')
})
