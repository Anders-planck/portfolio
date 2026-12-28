import { expect, test } from 'vitest'

import { toRuleContext } from '../content/rulecontext.fixture'
import type { Snapshot } from '../content/snapshot'
import { noteRule } from './noterule'
import { MAX_NOTES } from './tables'

const CONTEXT = toRuleContext({
  metricKeys: new Set(['sdk-downloads']),
  noteSlugClaims: [
    { key: 'note-a', slug: 'review-agenti' },
    { key: 'note-b', slug: 'altra-nota' },
  ],
  noteCount: 2,
  shownProjectKeys: new Set(['sdk', 'expo']),
})

function toNote({
  slug = 'review-agenti',
  body = 'Testo.',
  title = 'Titolo',
  linkedProjectKeys = [],
}: {
  slug?: string
  body?: string
  title?: string
  linkedProjectKeys?: string[]
} = {}): Snapshot {
  return {
    collection: 'note',
    key: 'note-a',
    fields: { slug, topic: 'ai', linkedProjectKeys },
    content: [{ locale: 'it', title, summary: 'Sintesi.', body, seoSlug: '' }],
  }
}

function rulesOf(snapshot: Snapshot) {
  return noteRule(snapshot, CONTEXT).map(({ rule, severity, locale }) => ({
    rule,
    severity,
    locale,
  }))
}

test('a note the site can show has no findings', () => {
  expect(noteRule(toNote(), CONTEXT)).toEqual([])
})

test('a note may link the projects that exist and no others', () => {
  expect(
    noteRule(toNote({ linkedProjectKeys: ['sdk', 'expo'] }), CONTEXT),
  ).toEqual([])
  expect(rulesOf(toNote({ linkedProjectKeys: ['sdk', 'sparito'] }))).toEqual([
    { rule: 'note-linked-project', severity: 'block', locale: null },
  ])
})

test('a slug must be lowercase words joined by hyphens', () => {
  for (const slug of ['', 'Review', 'due parole', '-x', 'a--b']) {
    expect(rulesOf(toNote({ slug }))).toEqual([
      { rule: 'note-slug', severity: 'block', locale: null },
    ])
  }
})

test('two notes never share a slug', () => {
  expect(rulesOf(toNote({ slug: 'altra-nota' }))).toEqual([
    { rule: 'note-slug-taken', severity: 'block', locale: null },
  ])
})

test('a note needs an Italian title', () => {
  expect(rulesOf(toNote({ title: ' ' }))).toEqual([
    { rule: 'note-title', severity: 'block', locale: 'it' },
  ])
  const englishOnly: Snapshot = {
    collection: 'note',
    key: 'note-a',
    fields: { slug: 'review-agenti', topic: 'ai', linkedProjectKeys: [] },
    content: [
      { locale: 'en', title: 'Title', summary: '', body: '', seoSlug: '' },
    ],
  }
  expect(rulesOf(englishOnly)).toEqual([
    { rule: 'note-title', severity: 'block', locale: 'it' },
  ])
})

test('directive problems in the body block, with their line', () => {
  const findings = noteRule(toNote({ body: 'Testo\n\n::video{}' }), CONTEXT)
  expect(findings).toMatchObject([
    {
      rule: 'note-unknown-directive',
      severity: 'block',
      field: 'body',
      locale: 'it',
      message: expect.stringContaining('line 3') as unknown,
    },
  ])
})

test('a metric directive must name an existing metric', () => {
  expect(rulesOf(toNote({ body: '::metric{key="sdk-downloads"}' }))).toEqual([])
  expect(rulesOf(toNote({ body: '::metric{key="missing"}' }))).toEqual([
    { rule: 'unknown-metric', severity: 'block', locale: 'it' },
  ])
})

test('a metric directive naming a source with no value blocks', () => {
  const snapshot = toNote({ body: '::metric{key="sdk-downloads"}' })
  const context = toRuleContext({
    ...CONTEXT,
    metricKeysWithoutValue: new Set(['sdk-downloads']),
  })

  expect(noteRule(snapshot, context)).toMatchObject([
    {
      rule: 'metric-without-value',
      severity: 'block',
      field: 'body',
      metricKey: 'sdk-downloads',
    },
  ])
})

test('a figure is left to the media rule', () => {
  expect(rulesOf(toNote({ body: '::figure{media="m1"}' }))).toEqual([])
})

test('a note past the read cap blocks, so no list ever leaves one out', () => {
  expect(
    noteRule(toNote(), { ...CONTEXT, noteCount: MAX_NOTES + 1 }).map(
      (finding) => finding.rule,
    ),
  ).toEqual(['note-limit'])
})

test('other collections are not this rule’s business', () => {
  const profile: Snapshot = {
    collection: 'profile',
    key: 'main',
    fields: {
      name: '',
      email: '',
      links: [],
      isAvailable: false,
      skills: { frontend: '', backend: '', infra: '' },
    },
    content: [],
  }
  expect(noteRule(profile, CONTEXT)).toEqual([])
})

test('slug findings never repeat the slug, which may hold a reserved term', () => {
  const findings = [
    ...noteRule(toNote({ slug: 'Quuxbrand Wow' }), CONTEXT),
    ...noteRule(toNote({ slug: 'quuxbrand' }), {
      ...CONTEXT,
      noteSlugClaims: [{ key: 'other', slug: 'quuxbrand' }],
    }),
  ]

  expect(findings.length).toBeGreaterThan(1)
  expect(JSON.stringify(findings).toLowerCase()).not.toContain('quux')
})
