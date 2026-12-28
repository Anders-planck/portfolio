import { expect, test } from 'vitest'

import {
  createReservedTermMatcher,
  hashReservedTerm,
} from '../reserved/matcher'
import type { RuleName } from '../rules/names'
import { EMPTY_PROFILE_CONTENT_FIELDS, EMPTY_PROFILE_FIELDS } from './profile'
import { toRuleContext } from './rulecontext.fixture'
import { hasBlockingFinding, type Rule, runPublishRules } from './rules'
import type { Snapshot } from './snapshot'

const SNAPSHOT: Snapshot = {
  collection: 'profile',
  key: 'main',
  fields: EMPTY_PROFILE_FIELDS,
  content: [{ ...EMPTY_PROFILE_CONTENT_FIELDS, locale: 'en' }],
}

const NO_METRICS = toRuleContext()

const emptySubtitleRule: Rule = (snapshot) =>
  (snapshot.collection === 'profile' ? snapshot.content : [])
    .filter((record) => record.subtitle === '')
    .map((record) => ({
      rule: 'empty-subtitle' as RuleName,
      severity: 'warn',
      field: 'subtitle',
      locale: record.locale,
      message: 'Subtitle is empty',
    }))

test('with no rules nothing is found', () => {
  expect(runPublishRules([SNAPSHOT], [], NO_METRICS)).toEqual([])
})

test('findings are tagged with the document they are about', () => {
  expect(runPublishRules([SNAPSHOT], [emptySubtitleRule], NO_METRICS)).toEqual([
    {
      collection: 'profile',
      key: 'main',
      rule: 'empty-subtitle' as RuleName,
      severity: 'warn',
      field: 'subtitle',
      locale: 'en',
      message: 'Subtitle is empty',
    },
  ])
})

test('a rule that finds a field more than once says it once', () => {
  const numeralsRule: Rule = (snapshot) =>
    ['0', '4', '2', '7'].map((numeral, position) => ({
      rule: 'free-numeral',
      severity: 'block',
      field: position < 3 ? 'title' : 'subtitle',
      locale: snapshot.collection === 'profile' ? 'it' : null,
      message: `Free number "${numeral}"`,
    }))

  expect(
    runPublishRules([SNAPSHOT], [numeralsRule], NO_METRICS).map(
      ({ rule, field, locale }) => `${rule} ${field} ${String(locale)}`,
    ),
  ).toEqual(['free-numeral title it', 'free-numeral subtitle it'])
})

test('only a block finding stops a publish', () => {
  const warning = {
    collection: 'profile',
    key: 'main',
    rule: 'empty-subtitle' as RuleName,
    severity: 'warn',
    field: 'subtitle',
    locale: 'en',
    message: 'Subtitle is empty',
  } as const

  expect(hasBlockingFinding([warning])).toBe(false)
  expect(hasBlockingFinding([warning, { ...warning, severity: 'block' }])).toBe(
    true,
  )
})

test('a check the owner turned off in Regole drops out of publish', () => {
  const placeholderRule: Rule = () => [
    {
      rule: 'placeholder',
      severity: 'block',
      field: 'subtitle',
      locale: 'en',
      message: 'Placeholder',
    },
  ]
  const ruleSettings = new Map([
    ['placeholder', { isEnabled: false, severity: 'block' }] as const,
  ])

  expect(
    runPublishRules(
      [SNAPSHOT],
      [placeholderRule],
      toRuleContext({ ruleSettings }),
    ),
  ).toEqual([])
})

test('a message that repeats a reserved term is replaced, never stored or shown', () => {
  const outcome = hashReservedTerm(
    'a-test-salt-that-is-at-least-thirty-two-bytes',
    'Quuxbrand',
  )
  if (outcome.kind !== 'hash') {
    throw new Error('the synthetic term was refused')
  }
  const echoingRule: Rule = () => [
    {
      rule: 'echo' as RuleName,
      severity: 'block',
      field: 'chapterMotion.quuxbrand',
      locale: 'en',
      message: 'Placeholder "{{quuxbrand}}": write the real text',
    },
  ]
  const context = toRuleContext({
    reservedTerms: createReservedTermMatcher(
      'a-test-salt-that-is-at-least-thirty-two-bytes',
      [outcome.hash],
    ),
  })

  const [finding] = runPublishRules([SNAPSHOT], [echoingRule], context)

  expect(finding).toMatchObject({ rule: 'echo', severity: 'block' })
  expect(JSON.stringify(finding).toLowerCase()).not.toContain('quux')
})
