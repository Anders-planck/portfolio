import { expect, test } from 'vitest'

import { EMPTY_PROFILE_CONTENT_FIELDS, EMPTY_PROFILE_FIELDS } from './profile'
import { referenceRule } from './referencerule'
import { toRuleContext } from './rulecontext.fixture'
import type { Snapshot } from './snapshot'

const CONTEXT = toRuleContext({ metricKeys: new Set(['sdk-commits']) })

function toProfileSnapshot(subtitle: string): Snapshot {
  return {
    collection: 'profile',
    key: 'main',
    fields: EMPTY_PROFILE_FIELDS,
    content: [{ ...EMPTY_PROFILE_CONTENT_FIELDS, locale: 'it', subtitle }],
  }
}

test('a reference to an existing metric passes', () => {
  expect(
    referenceRule(toProfileSnapshot('{{m:sdk-commits}} commit'), CONTEXT),
  ).toEqual([])
})

test('a reference to a metric that does not exist blocks', () => {
  expect(
    referenceRule(toProfileSnapshot('{{m:leco-commits}} commit'), CONTEXT),
  ).toEqual([
    {
      rule: 'unknown-metric',
      severity: 'block',
      field: 'subtitle',
      locale: 'it',
      message: 'No metric has this key',
    },
  ])
})

test('a reference to a metric with no value yet blocks', () => {
  const context = toRuleContext({
    metricKeys: new Set(['sdk-commits']),
    metricKeysWithoutValue: new Set(['sdk-commits']),
  })

  expect(
    referenceRule(toProfileSnapshot('{{m:sdk-commits}} commit'), context),
  ).toEqual([
    {
      rule: 'metric-without-value',
      severity: 'block',
      field: 'subtitle',
      locale: 'it',
      message: 'The metric has no value yet',
      metricKey: 'sdk-commits',
    },
  ])
})

test('a malformed reference blocks', () => {
  expect(
    referenceRule(
      toProfileSnapshot('{{ m:sdk-commits }} e {{M:sdk}}'),
      CONTEXT,
    ),
  ).toMatchObject([
    {
      rule: 'malformed-metric-reference',
      severity: 'block',
      field: 'subtitle',
    },
    {
      rule: 'malformed-metric-reference',
      severity: 'block',
      field: 'subtitle',
    },
  ])
})

test('references in a note body are checked like any prose', () => {
  const note: Snapshot = {
    collection: 'note',
    key: 'note-a',
    fields: { slug: 'nota', topic: 'ai', linkedProjectKeys: [] },
    content: [
      {
        locale: 'it',
        title: '{{m:sdk-commits}} commit',
        summary: '',
        seoSlug: '',
        body: '## Con {{m:leco-commits}}\n\nE {{ m:sdk }} qui. `{{m:in-code}}`',
      },
    ],
  }

  expect(
    referenceRule(note, CONTEXT).map(({ rule, field }) => [rule, field]),
  ).toEqual([
    ['unknown-metric', 'body'],
    ['malformed-metric-reference', 'body'],
  ])
})
