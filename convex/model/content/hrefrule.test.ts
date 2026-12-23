import { expect, test } from 'vitest'

import { hrefRule } from './hrefrule'
import { EMPTY_PROFILE_FIELDS } from './profile'
import type { Snapshot } from './snapshot'

function toPageSnapshot(href: string): Snapshot {
  return {
    collection: 'page',
    key: 'home',
    fields: {
      chapters: [
        { key: 'hero', scrollShare: 10, isVisible: true, source: 'page' },
      ],
    },
    content: [
      {
        locale: 'it',
        chapters: [
          {
            chapterKey: 'hero',
            eyebrow: '',
            title: '',
            body: '',
            points: [],
            ctas: [{ label: 'Vai', href }],
          },
        ],
      },
    ],
  }
}

function toProfileSnapshot(href: string): Snapshot {
  return {
    collection: 'profile',
    key: 'main',
    fields: { ...EMPTY_PROFILE_FIELDS, links: [{ label: 'GitHub', href }] },
    content: [],
  }
}

test.each(['/lavori', 'https://github.com/x', 'mailto:me@example.com', '#a'])(
  'the address %s passes',
  (href) => {
    expect(hrefRule(toPageSnapshot(href))).toEqual([])
    expect(hrefRule(toProfileSnapshot(href))).toEqual([])
  },
)

test.each(['javascript:alert(1)', 'data:text/html,x', '//evil.example', ''])(
  'the address "%s" blocks a call to action and a Profile link',
  (href) => {
    expect(hrefRule(toPageSnapshot(href))).toMatchObject([
      {
        rule: 'unsafe-address',
        severity: 'block',
        field: 'chapters.hero.ctas.0.href',
        locale: 'it',
      },
    ])
    expect(hrefRule(toProfileSnapshot(href))).toMatchObject([
      {
        rule: 'unsafe-address',
        severity: 'block',
        field: 'links.0.href',
        locale: null,
      },
    ])
  },
)

test.each([
  ['non-una-mail', ['invalid-email']],
  ['nome@dominio', ['invalid-email']],
  ['due parole@dominio.it', ['invalid-email']],
  ['nome@dominio.it', []],
  ['', []],
])('the Profile email "%s" finds %o', (email, rules) => {
  const findings = hrefRule({
    collection: 'profile',
    key: 'profile',
    fields: { ...EMPTY_PROFILE_FIELDS, email },
    content: [],
  })

  expect(findings.map(({ rule }) => rule)).toEqual(rules)
})
