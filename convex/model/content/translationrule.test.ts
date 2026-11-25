import { expect, test } from 'vitest'

import { EMPTY_NOTE_CONTENT_FIELDS, EMPTY_NOTE_FIELDS } from '../notes/fields'
import type { Locale } from './locales'
import type { Snapshot } from './snapshot'
import { translationCoverageRule } from './translationrule'

function toNote(
  content: { locale: Locale; title: string; summary?: string }[],
): Snapshot {
  return {
    collection: 'note',
    key: 'note-a',
    fields: EMPTY_NOTE_FIELDS,
    content: content.map((record) => ({
      ...EMPTY_NOTE_CONTENT_FIELDS,
      ...record,
    })),
  }
}

test('a locale without the document warns once for the whole locale', () => {
  const note = toNote([
    { locale: 'it', title: 'Titolo' },
    { locale: 'en', title: 'Title' },
    { locale: 'fr', title: 'Titre' },
  ])

  expect(translationCoverageRule(note)).toEqual([
    {
      rule: 'translation-coverage',
      severity: 'warn',
      field: 'content',
      locale: 'de',
      message: 'No translation yet',
    },
  ])
})

test('a field written in Italian and empty in a translation warns for that field', () => {
  const note = toNote([
    { locale: 'it', title: 'Titolo', summary: 'Sintesi' },
    { locale: 'en', title: 'Title', summary: ' ' },
    { locale: 'fr', title: 'Titre', summary: 'Résumé' },
    { locale: 'de', title: 'Titel', summary: 'Zusammenfassung' },
  ])

  expect(translationCoverageRule(note)).toMatchObject([
    { field: 'summary', locale: 'en', severity: 'warn' },
  ])
})

test('a document with no Italian prose yet has nothing to compare', () => {
  expect(
    translationCoverageRule(toNote([{ locale: 'en', title: 'Title' }])),
  ).toEqual([])
})
