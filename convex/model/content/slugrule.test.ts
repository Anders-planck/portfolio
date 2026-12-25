import { describe, expect, test } from 'vitest'

import { createProjectSnapshot } from '../projects/projects.fixture'
import type { LocalizedSlug } from './localizedslug'
import { toRuleContext } from './rulecontext.fixture'
import { toSiteSettingsSnapshot } from './sitesettings.fixture'
import { slugRule } from './slugrule'
import type { Snapshot } from './snapshot'
import { toLocalizedSlugsOfSnapshot } from './snapshotslugs'

function toProject(seoSlug: string, key = 'bussola') {
  return createProjectSnapshot(key, { content: { seoSlug }, locale: 'en' })
}

function toNote(seoSlug: string, slug = 'primo'): Snapshot {
  return {
    collection: 'note',
    key: 'note-a',
    fields: { slug, topic: 'ai', linkedProjectKeys: [] },
    content: [{ locale: 'en', title: 'T', summary: '', body: '', seoSlug }],
  }
}

function toClaim(overrides: Partial<LocalizedSlug> = {}): LocalizedSlug {
  return {
    kind: 'project',
    key: 'faro',
    locale: 'en',
    slug: 'lighthouse',
    ...overrides,
  }
}

function findRules(
  snapshot: Snapshot,
  context = toRuleContext({ shownProjectKeys: new Set(['bussola']) }),
) {
  return slugRule(snapshot, context).map(
    ({ rule, field, locale }) => `${rule} ${field} ${locale}`,
  )
}

describe('slug rule', () => {
  test('a document without a slug, or a well-formed one, passes', () => {
    expect(findRules(toProject(''))).toEqual([])
    expect(findRules(toProject('compass'))).toEqual([])
    expect(findRules(toNote('first-note'))).toEqual([])
  })

  test('documents that hold no slugs are not checked', () => {
    expect(findRules(toSiteSettingsSnapshot())).toEqual([])
  })

  test('a slug that is not lowercase words with hyphens is refused', () => {
    for (const slug of ['Compass', 'a', '../etc', 'x'.repeat(65)]) {
      expect(findRules(toProject(slug))).toEqual(['slug-address seoSlug en'])
    }
  })

  test('two projects cannot share an address in a language, a note may', () => {
    const context = toRuleContext({
      shownProjectKeys: new Set(['bussola', 'faro']),
      slugClaims: [toClaim({ slug: 'compass' })],
    })
    expect(findRules(toProject('compass'), context)).toEqual([
      'slug-duplicate seoSlug en',
    ])
    expect(findRules(toNote('compass'), context)).toEqual([])
    expect(
      findRules(
        toProject('compass'),
        toRuleContext({
          shownProjectKeys: new Set(['bussola', 'faro']),
          slugClaims: [toClaim({ slug: 'compass', locale: 'fr' })],
        }),
      ),
    ).toEqual([])
  })

  test('the claim of the document itself is not a duplicate', () => {
    const context = toRuleContext({
      shownProjectKeys: new Set(['bussola']),
      slugClaims: toLocalizedSlugsOfSnapshot(toProject('compass')),
    })
    expect(findRules(toProject('compass'), context)).toEqual([])
  })

  test('a project cannot take the key another project already has, shown or hidden', () => {
    const context = toRuleContext({
      projectKeys: new Set(['bussola', 'faro']),
      shownProjectKeys: new Set(['bussola']),
    })
    expect(findRules(toProject('faro'), context)).toEqual([
      'slug-taken seoSlug en',
    ])
    expect(findRules(toProject('bussola'), context)).toEqual([])
  })

  test('a note cannot take the slug another note already has', () => {
    const context = toRuleContext({
      noteSlugClaims: [
        { key: 'n1', slug: 'primo' },
        { key: 'n2', slug: 'secondo' },
      ],
    })
    expect(findRules(toNote('secondo'), context)).toEqual([
      'slug-taken seoSlug en',
    ])
    expect(findRules(toNote('primo'), context)).toEqual([])
  })
})
