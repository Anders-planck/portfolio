import { describe, expect, test } from 'vitest'

import type { LocalizedSlug } from './localizedslug'
import { toRuleContext } from './rulecontext.fixture'
import { toSiteSettingsSnapshot } from './sitesettings.fixture'
import { slugRule } from './slugrule'

function toEntry(overrides: Partial<LocalizedSlug> = {}): LocalizedSlug {
  return {
    kind: 'project',
    key: 'bussola',
    locale: 'en',
    slug: 'compass',
    ...overrides,
  }
}

function findRules(
  localizedSlugs: LocalizedSlug[],
  context = toRuleContext({ shownProjectKeys: new Set(['bussola']) }),
) {
  return slugRule(toSiteSettingsSnapshot({ localizedSlugs }), context).map(
    ({ rule, field, locale }) => `${rule} ${field} ${locale}`,
  )
}

describe('slug rule', () => {
  test('a well-formed address passes', () => {
    expect(findRules([toEntry()])).toEqual([])
  })

  test('only the site settings are checked', () => {
    expect(
      slugRule(
        { collection: 'profile', key: 'profile' } as never,
        toRuleContext(),
      ),
    ).toEqual([])
  })

  test('a slug that is not lowercase words with hyphens is refused', () => {
    expect(findRules([toEntry({ slug: 'Compass' })])).toEqual([
      'slug-address localizedSlugs.0.slug en',
    ])
    expect(findRules([toEntry({ slug: 'a' })])).toEqual([
      'slug-address localizedSlugs.0.slug en',
    ])
    expect(findRules([toEntry({ slug: '../etc' })])).toEqual([
      'slug-address localizedSlugs.0.slug en',
    ])
  })

  test('two documents cannot share an address in a language', () => {
    expect(
      findRules([toEntry(), toEntry({ key: 'faro', slug: 'compass' })]),
    ).toEqual(['slug-duplicate localizedSlugs.1.slug en'])
    expect(
      findRules([toEntry(), toEntry({ key: 'faro', locale: 'fr' })]),
    ).toEqual([])
  })

  test('a document has one address per language', () => {
    expect(findRules([toEntry(), toEntry({ slug: 'north-star' })])).toEqual([
      'slug-repeated localizedSlugs.1.slug en',
    ])
  })

  test('a project cannot take the key another project already has', () => {
    const context = toRuleContext({
      shownProjectKeys: new Set(['bussola', 'faro']),
    })
    expect(findRules([toEntry({ slug: 'faro' })], context)).toEqual([
      'slug-taken localizedSlugs.0.slug en',
    ])
    expect(findRules([toEntry({ slug: 'bussola' })], context)).toEqual([])
  })

  test('a note cannot take the slug another note already has', () => {
    const context = toRuleContext({
      noteSlugClaims: [
        { key: 'n1', slug: 'primo' },
        { key: 'n2', slug: 'secondo' },
      ] as never,
    })
    expect(
      findRules(
        [toEntry({ kind: 'note', key: 'primo', slug: 'secondo' })],
        context,
      ),
    ).toEqual(['slug-taken localizedSlugs.0.slug en'])
  })
})
