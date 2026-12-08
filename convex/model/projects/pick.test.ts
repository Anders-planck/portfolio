import { expect, test } from 'vitest'

import { EMPTY_PROJECT_CONTENT_FIELDS } from '../content/project'
import { pickProjectContent } from './pick'

const ITALIAN = {
  ...EMPTY_PROJECT_CONTENT_FIELDS,
  locale: 'it' as const,
  title: 'Titolo',
  problem: 'Problema',
  limits: ['Limite uno'],
}
const PARTIAL_ENGLISH = {
  ...EMPTY_PROJECT_CONTENT_FIELDS,
  locale: 'en' as const,
  title: 'Title',
}

test('each field comes from the first asked locale where it is written', () => {
  const { content, usedLocales } = pickProjectContent(
    [ITALIAN, PARTIAL_ENGLISH],
    ['en', 'it'],
  )

  expect(content.title).toBe('Title')
  expect(content.problem).toBe('Problema')
  expect(content.limits).toEqual(['Limite uno'])
  expect(usedLocales).toEqual(['en', 'it'])
})

test('a list with a blank entry or blank text falls back whole', () => {
  const italian = {
    ...ITALIAN,
    limits: ['a', 'b'],
    stats: [
      { label: 'Anni', value: '3' },
      { label: 'Test', value: '9' },
    ],
  }
  // `limits.1` and `stats.1.label` saved alone, the entries before them blank.
  const english = {
    ...PARTIAL_ENGLISH,
    limits: ['', 'b-en'],
    stats: [
      { label: '', value: '' },
      { label: 'Tests', value: '' },
    ],
  }

  const { content } = pickProjectContent([english, italian], ['en', 'it'])

  expect(content.limits).toEqual(['a', 'b'])
  expect(content.stats).toEqual(italian.stats)
})

test('a blank text or an empty list counts as not written', () => {
  const { content } = pickProjectContent(
    [{ ...PARTIAL_ENGLISH, title: '  ', limits: [] }, ITALIAN],
    ['en', 'it'],
  )

  expect(content.title).toBe('Titolo')
  expect(content.limits).toEqual(['Limite uno'])
})

test('a field no asked locale wrote is empty, and uses no locale', () => {
  const { content, usedLocales } = pickProjectContent([PARTIAL_ENGLISH], ['en'])

  expect(content.problem).toBe('')
  expect(usedLocales).toEqual(['en'])
})

test('a locale the project has no record for is skipped', () => {
  const { content, usedLocales } = pickProjectContent([ITALIAN], ['fr', 'it'])

  expect(content.title).toBe('Titolo')
  expect(usedLocales).toEqual(['it'])
})
