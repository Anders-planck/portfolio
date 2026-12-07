import { expect, test } from 'vitest'

import { EMPTY_NOTE_CONTENT_FIELDS, EMPTY_NOTE_FIELDS } from '../notes/fields'
import { placeholderRule } from './placeholderrule'
import { EMPTY_PROFILE_CONTENT_FIELDS, EMPTY_PROFILE_FIELDS } from './profile'
import type { Snapshot } from './snapshot'

function toNote(body: string): Snapshot {
  return {
    collection: 'note',
    key: 'note-a',
    fields: EMPTY_NOTE_FIELDS,
    content: [{ ...EMPTY_NOTE_CONTENT_FIELDS, locale: 'it', body }],
  }
}

test('a bracketed placeholder in prose blocks with its field and locale', () => {
  const profile: Snapshot = {
    collection: 'profile',
    key: 'main',
    fields: EMPTY_PROFILE_FIELDS,
    content: [
      {
        ...EMPTY_PROFILE_CONTENT_FIELDS,
        locale: 'en',
        subtitle: 'Built for [client name], see [...]',
      },
    ],
  }

  expect(placeholderRule(profile)).toEqual([
    {
      rule: 'placeholder',
      severity: 'block',
      field: 'subtitle',
      locale: 'en',
      message: 'Placeholder left in the copy: write the real text',
    },
    {
      rule: 'placeholder',
      severity: 'block',
      field: 'subtitle',
      locale: 'en',
      message: 'Placeholder left in the copy: write the real text',
    },
  ])
})

test('Markdown links, directives and code keep their brackets', () => {
  const body = [
    'Un [link](https://example.com) nel testo.',
    '',
    '::figure[La chat]{media="media-one"}',
    '',
    'Il codice `items[0]` resta codice.',
  ].join('\n')

  expect(placeholderRule(toNote(body))).toEqual([])
})

test('a placeholder in a note paragraph blocks', () => {
  expect(placeholderRule(toNote('Il cliente [da confermare].'))).toMatchObject([
    { rule: 'placeholder', field: 'body', locale: 'it' },
  ])
})
