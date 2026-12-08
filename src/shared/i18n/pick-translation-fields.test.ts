import { expect, test } from 'vitest'

import type { Locale } from './locale'
import {
  pickTranslationFields,
  type TranslationFieldGroup,
} from './pick-translation-fields'

interface Article {
  locale: Locale
  title: string
  body: string[]
}

const GROUPS: TranslationFieldGroup<Article, 'title' | 'body'>[] = [
  { name: 'title', keys: ['title'], isWritten: ({ title }) => title !== '' },
  { name: 'body', keys: ['body'], isWritten: ({ body }) => body.length > 0 },
]

const italian: Article = { locale: 'it', title: 'Ciao', body: ['Corpo'] }

test('a translation written in every field is the requested one', () => {
  const french: Article = { locale: 'fr', title: 'Salut', body: ['Texte'] }
  const picked = pickTranslationFields([italian, french], 'fr', GROUPS)
  expect(picked).toMatchObject({
    kind: 'requested',
    locale: 'fr',
    content: french,
  })
  expect(picked.kind === 'missing' ? null : picked.toGroupLocale('body')).toBe(
    'fr',
  )
})

test('a field the requested locale left empty comes from the next locale, the others stay', () => {
  const french: Article = { locale: 'fr', title: 'Salut', body: [] }
  const picked = pickTranslationFields([italian, french], 'fr', GROUPS)
  expect(picked).toMatchObject({
    kind: 'fallback',
    locale: 'it',
    content: { title: 'Salut', body: ['Corpo'] },
  })
  if (picked.kind === 'missing') {
    throw new Error('Expected a translation')
  }
  expect([picked.toGroupLocale('title'), picked.toGroupLocale('body')]).toEqual(
    ['fr', 'it'],
  )
})

test('English is tried before Italian', () => {
  const english: Article = { locale: 'en', title: 'Hello', body: ['Text'] }
  const german: Article = { locale: 'de', title: 'Hallo', body: [] }
  expect(
    pickTranslationFields([italian, english, german], 'de', GROUPS),
  ).toMatchObject({
    kind: 'fallback',
    locale: 'en',
    content: { title: 'Hallo', body: ['Text'] },
  })
})

test('a translation with nothing written anywhere is missing', () => {
  const blank: Article = { locale: 'en', title: '', body: [] }
  expect(pickTranslationFields([blank], 'en', GROUPS)).toEqual({
    kind: 'missing',
  })
  expect(pickTranslationFields([], 'en', GROUPS)).toEqual({ kind: 'missing' })
})
