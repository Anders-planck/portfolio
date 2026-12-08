import { describe, expect, test } from 'vitest'

import { seoRule } from './seorule'
import type { SiteSettingsFields } from './sitesettings'
import { toSiteSettingsSnapshot } from './sitesettings.fixture'

function findRules(
  title: string,
  page: 'home' | 'project' = 'home',
  description = '',
) {
  return seoRule(
    toSiteSettingsSnapshot({}, { en: { [page]: { title, description } } }),
  ).map(({ rule, severity, field }) => `${rule} ${severity} ${field}`)
}

describe('seo rule', () => {
  test('plain titles and descriptions pass', () => {
    expect(findRules('Anders Planck · Software Engineer')).toEqual([])
  })

  test('only a template page may hold {title}, and nothing else in braces', () => {
    expect(findRules('{title} · Anders Planck', 'project')).toEqual([])
    expect(findRules('{title} · Anders Planck', 'home')).toEqual([
      'seo-placeholder block seo.home.title',
    ])
    expect(findRules('{name} · Anders Planck', 'project')).toEqual([
      'seo-placeholder block seo.project.title',
    ])
  })

  test('a line break or control character is refused', () => {
    expect(findRules('One\nTwo')).toEqual([
      'seo-single-line block seo.home.title',
    ])
    expect(findRules('x', 'home', 'a\u0000b')).toEqual([
      'seo-single-line block seo.home.description',
    ])
  })

  test('text past the advised length only warns', () => {
    expect(findRules('x'.repeat(71))).toEqual([
      'seo-length warn seo.home.title',
    ])
    expect(findRules('x', 'home', 'y'.repeat(156))).toEqual([
      'seo-length warn seo.home.description',
    ])
    expect(findRules('x'.repeat(70), 'home', 'y'.repeat(155))).toEqual([])
  })

  test('the menu must hold each section once', () => {
    const menu = (sections: SiteSettingsFields['menu']) =>
      seoRule(toSiteSettingsSnapshot({ menu: sections })).map(
        ({ rule }) => rule,
      )
    expect(
      menu([
        { section: 'projects', isVisible: true },
        { section: 'notes', isVisible: false },
        { section: 'careerPath', isVisible: true },
      ]),
    ).toEqual([])
    expect(
      menu([
        { section: 'projects', isVisible: true },
        { section: 'projects', isVisible: true },
        { section: 'careerPath', isVisible: true },
      ]),
    ).toEqual(['site-menu'])
  })
})
