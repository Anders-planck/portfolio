import { expect, test } from 'vitest'

import type { Id } from '../../_generated/dataModel'
import { EMPTY_NOTE_CONTENT_FIELDS, EMPTY_NOTE_FIELDS } from '../notes/fields'
import {
  createReservedTermMatcher,
  hashReservedTerm,
} from '../reserved/matcher'
import { EMPTY_PROFILE_CONTENT_FIELDS, EMPTY_PROFILE_FIELDS } from './profile'
import { reservedTermRule } from './reservedrule'
import { toRuleContext } from './rulecontext.fixture'
import type { Snapshot } from './snapshot'

// Synthetic salt and term: real reserved terms never appear in the repo.
const SALT = 'a-test-salt-that-is-at-least-thirty-two-bytes'
const TERM = 'Quuxbrand'
const MEDIA_ID = 'media-one'

function toMatcher() {
  const outcome = hashReservedTerm(SALT, TERM)
  if (outcome.kind !== 'hash') {
    throw new Error('the synthetic term was refused')
  }
  return createReservedTermMatcher(SALT, [outcome.hash])
}

const CONTEXT = toRuleContext({ reservedTerms: toMatcher() })

const FINDING = {
  rule: 'reserved-term',
  severity: 'block',
  message: 'This field holds a reserved term',
} as const

function toProfile(
  fields: Partial<Extract<Snapshot, { collection: 'profile' }>['fields']>,
  subtitles: Partial<Record<'it' | 'en', string>>,
): Snapshot {
  return {
    collection: 'profile',
    key: 'main',
    fields: { ...EMPTY_PROFILE_FIELDS, ...fields },
    content: Object.entries(subtitles).map(([locale, subtitle]) => ({
      ...EMPTY_PROFILE_CONTENT_FIELDS,
      locale: locale === 'en' ? 'en' : 'it',
      subtitle,
    })),
  }
}

test('a term in one locale blocks that field and locale, and never names the term', () => {
  const findings = reservedTermRule(
    toProfile({}, { it: 'Ho lavorato a quuxbrand.', en: 'I worked on it.' }),
    CONTEXT,
  )

  expect(findings).toEqual([{ ...FINDING, field: 'subtitle', locale: 'it' }])
  expect(JSON.stringify(findings).toLowerCase()).not.toContain('quuxbrand')
})

test('addresses and nested labels are read too', () => {
  const links = [{ label: 'Lavoro', href: 'https://quuxbrand.example/team' }]

  expect(reservedTermRule(toProfile({ links }, {}), CONTEXT)).toEqual([
    { ...FINDING, field: 'links.0.href', locale: null },
  ])
})

test('a note slug and its Markdown are read as written', () => {
  const note: Snapshot = {
    collection: 'note',
    key: 'note-a',
    fields: { ...EMPTY_NOTE_FIELDS, slug: 'lancio-quuxbrand' },
    content: [
      {
        ...EMPTY_NOTE_CONTENT_FIELDS,
        locale: 'it',
        body: '[un link](https://example.com/Quuxbrand)',
      },
    ],
  }

  expect(reservedTermRule(note, CONTEXT)).toEqual([
    { ...FINDING, field: 'slug', locale: null },
    { ...FINDING, field: 'body', locale: 'it' },
  ])
})

test('the file name and alt of a media the document shows are read', () => {
  const context = toRuleContext({
    reservedTerms: toMatcher(),
    media: new Map([
      [
        MEDIA_ID,
        {
          kind: 'file',
          fileName: 'cv-quuxbrand.pdf',
          bytes: 90_000,
          altByLocale: new Map(),
          unreviewedAltLocales: new Set(),
        },
      ],
    ]),
  })
  const profile = toProfile(
    { cvMediaId: MEDIA_ID as Id<'media'> },
    { it: 'Il mio CV.' },
  )

  expect(reservedTermRule(profile, context)).toEqual([
    { ...FINDING, field: 'cvMediaId', locale: null },
  ])
})

test('without stored terms nothing is found', () => {
  expect(
    reservedTermRule(toProfile({}, { it: 'quuxbrand' }), toRuleContext()),
  ).toEqual([])
})
