import { expect, test } from 'vitest'

import type { NotePageTranslation } from './note-query-options'
import {
  pickNextNoteTranslation,
  pickNotePageTranslation,
} from './pick-note-translation'

function createTranslation(
  locale: NotePageTranslation['locale'],
  copy: { title: string; summary: string; hasBody: boolean },
): NotePageTranslation {
  const toRuns = (text: string): NotePageTranslation['title'] =>
    text === '' ? [] : [{ kind: 'text', text, marks: [] }]
  return {
    locale,
    title: toRuns(copy.title),
    summary: toRuns(copy.summary),
    readingMinutes: copy.hasBody ? 4 : 0,
    blocks: copy.hasBody
      ? [{ kind: 'paragraph', inlines: toRuns(copy.title) }]
      : [],
    outline: [],
  }
}

const italian = createTranslation('it', {
  title: 'Ciao',
  summary: 'Riassunto',
  hasBody: true,
})

test('a note shows its own translation when it is written whole', () => {
  const french = createTranslation('fr', {
    title: 'Salut',
    summary: 'Résumé',
    hasBody: true,
  })
  expect(pickNotePageTranslation([italian, french], 'fr')).toMatchObject({
    kind: 'requested',
    locale: 'fr',
  })
})

test('a translation with only a title keeps it and takes the summary and body from the fallback', () => {
  const titleOnly = createTranslation('fr', {
    title: 'Salut',
    summary: '',
    hasBody: false,
  })
  const picked = pickNotePageTranslation([italian, titleOnly], 'fr')
  if (picked.kind === 'missing') {
    throw new Error('Expected a translation')
  }
  expect(picked.kind).toBe('fallback')
  expect(picked.content.title).toEqual(titleOnly.title)
  expect(picked.content.summary).toEqual(italian.summary)
  expect(picked.content.blocks).toEqual(italian.blocks)
  expect(picked.toGroupLocale('body')).toBe('it')
})

test('a summary from another language, which the page never shows, is no fallback', () => {
  const noSummary = createTranslation('it', {
    title: 'Ciao',
    summary: '',
    hasBody: true,
  })
  const english = createTranslation('en', {
    title: 'Hello',
    summary: 'Summary',
    hasBody: false,
  })
  const picked = pickNotePageTranslation([noSummary, english], 'it')

  expect(picked).toMatchObject({ kind: 'requested', locale: 'it' })
  expect(picked.kind !== 'missing' && picked.content.summary).toEqual(
    english.summary,
  )
})

test('a note nobody wrote anything of is missing', () => {
  expect(pickNextNoteTranslation([], 'de')).toEqual({ kind: 'missing' })
})
