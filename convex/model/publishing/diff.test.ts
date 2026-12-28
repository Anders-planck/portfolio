import { expect, test } from 'vitest'

import {
  EMPTY_PROFILE_CONTENT_FIELDS,
  EMPTY_PROFILE_FIELDS,
} from '../content/profile'
import type { Snapshot } from '../content/snapshot'
import { toFieldChanges } from './diff'

function toProfile(
  name: string,
  copies: { locale: 'it' | 'en'; subtitle: string }[],
  links: { label: string; href: string }[] = [],
): Snapshot {
  return {
    collection: 'profile',
    key: 'main',
    fields: { ...EMPTY_PROFILE_FIELDS, name, links },
    content: copies.map(({ locale, subtitle }) => ({
      ...EMPTY_PROFILE_CONTENT_FIELDS,
      locale,
      subtitle,
    })),
  }
}

test('identical documents have no changes, whatever the order of their locales', () => {
  const before = toProfile('Anders', [
    { locale: 'it', subtitle: 'Ciao' },
    { locale: 'en', subtitle: 'Hi' },
  ])
  const after = toProfile('Anders', [
    { locale: 'en', subtitle: 'Hi' },
    { locale: 'it', subtitle: 'Ciao' },
  ])

  expect(toFieldChanges(before, after)).toEqual([])
})

test('a changed field names its path, its locale and both texts', () => {
  const before = toProfile('Anders', [{ locale: 'it', subtitle: 'Ciao' }])
  const after = toProfile('Anders', [{ locale: 'it', subtitle: 'Salve' }])

  expect(toFieldChanges(before, after)).toEqual([
    { field: 'subtitle', locale: 'it', before: 'Ciao', after: 'Salve' },
  ])
})

test('a shared field has no locale', () => {
  const before = toProfile('Anders', [])
  const after = toProfile('Anders P.', [])

  expect(toFieldChanges(before, after)).toEqual([
    { field: 'name', locale: null, before: 'Anders', after: 'Anders P.' },
  ])
})

test('a locale added since shows its written fields as new', () => {
  const before = toProfile('Anders', [{ locale: 'it', subtitle: 'Ciao' }])
  const after = toProfile('Anders', [
    { locale: 'it', subtitle: 'Ciao' },
    { locale: 'en', subtitle: 'Hi' },
  ])

  expect(toFieldChanges(before, after)).toEqual([
    { field: 'subtitle', locale: 'en', before: null, after: 'Hi' },
  ])
})

test('a list with a blank entry counts as not written, like it does for a page', () => {
  const before = toProfile('Anders', [])
  const unfinished = toProfile(
    'Anders',
    [],
    [
      { label: 'GitHub', href: '/g' },
      { label: '', href: '' },
    ],
  )
  const complete = toProfile('Anders', [], [{ label: 'GitHub', href: '/g' }])

  expect(toFieldChanges(before, unfinished)).toEqual([])
  expect(toFieldChanges(before, complete)).toEqual([
    { field: 'links.0.label', locale: null, before: null, after: 'GitHub' },
    { field: 'links.0.href', locale: null, before: null, after: '/g' },
  ])
})

test('a page chapter edit shows, though other chapters have blank fields', () => {
  const toPage = (title: string): Snapshot => ({
    collection: 'page',
    key: 'home',
    fields: {
      chapters: [
        { key: 'percorso', scrollShare: 1, isVisible: true, source: 'page' },
      ],
    },
    content: [
      {
        locale: 'it',
        chapters: [
          {
            chapterKey: 'percorso',
            eyebrow: '',
            title,
            body: '',
            points: [],
            ctas: [],
          },
        ],
      },
    ],
  })

  expect(toFieldChanges(toPage('Prima'), toPage('Dopo'))).toEqual([
    { field: 'chapters.0.title', locale: 'it', before: 'Prima', after: 'Dopo' },
  ])
})

test('a chapter is named by its place on the page, in every locale', () => {
  const toChapter = (key: string) => ({
    key,
    scrollShare: 1,
    isVisible: true,
    source: 'page' as const,
  })
  const toPage = (title: string): Snapshot => ({
    collection: 'page',
    key: 'home',
    fields: { chapters: ['hero', 'percorso', 'lavori'].map(toChapter) },
    content: [
      {
        locale: 'en',
        chapters: [
          {
            chapterKey: 'lavori',
            eyebrow: '',
            title,
            body: '',
            points: [],
            ctas: [],
          },
        ],
      },
    ],
  })

  expect(toFieldChanges(toPage('Before'), toPage('After'))).toEqual([
    {
      field: 'chapters.2.title',
      locale: 'en',
      before: 'Before',
      after: 'After',
    },
  ])
})

test('a locale dropped shows its fields as removed', () => {
  const before = toProfile('Anders', [
    { locale: 'it', subtitle: 'Ciao' },
    { locale: 'en', subtitle: 'Hi' },
  ])
  const after = toProfile('Anders', [{ locale: 'it', subtitle: 'Ciao' }])

  expect(toFieldChanges(before, after)).toEqual([
    { field: 'subtitle', locale: 'en', before: 'Hi', after: null },
  ])
})

test('a blank text and a missing one are the same', () => {
  const before = toProfile('Anders', [{ locale: 'it', subtitle: '' }])
  const after = toProfile('Anders', [])

  expect(toFieldChanges(before, after)).toEqual([])
})

test('a document never published has every written field as new', () => {
  const after = toProfile('Anders', [{ locale: 'it', subtitle: 'Ciao' }])

  expect(toFieldChanges(null, after)).toEqual([
    { field: 'name', locale: null, before: null, after: 'Anders' },
    { field: 'isAvailable', locale: null, before: null, after: 'false' },
    { field: 'subtitle', locale: 'it', before: null, after: 'Ciao' },
  ])
})

test('list entries are told apart by position', () => {
  const before = toProfile(
    'Anders',
    [],
    [{ label: 'A', href: 'https://a.test' }],
  )
  const after = toProfile(
    'Anders',
    [],
    [{ label: 'A', href: 'https://b.test' }],
  )

  expect(toFieldChanges(before, after)).toEqual([
    {
      field: 'links.0.href',
      locale: null,
      before: 'https://a.test',
      after: 'https://b.test',
    },
  ])
})
