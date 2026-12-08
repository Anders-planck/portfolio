import { describe, expect, test } from 'vitest'

import { toSiteSettingsSnapshot } from '../content/sitesettings.fixture'
import type { SnapshotOf } from '../content/snapshot'
import { createProjectSnapshot } from '../projects/projects.fixture'
import {
  toEnabledLocales,
  toServedRedirects,
  toServedSiteSettings,
  toServedSlugs,
} from './serve'

describe('served site settings', () => {
  test('before anything is published everything is on and no SEO is written', () => {
    const served = toServedSiteSettings(null, ['it'])
    expect(served.menu).toEqual(['projects', 'notes', 'careerPath'])
    expect(served.isCvButtonVisible).toBe(true)
    expect(served.enabledLocales).toEqual(['it', 'en', 'fr', 'de'])
    expect(served.seo.home).toEqual({
      title: '',
      description: '',
      ogMediaId: null,
    })
  })

  test('a hidden section leaves the menu and the order is kept', () => {
    const served = toServedSiteSettings(
      toSiteSettingsSnapshot({
        menu: [
          { section: 'careerPath', isVisible: true },
          { section: 'notes', isVisible: false },
          { section: 'projects', isVisible: true },
        ],
      }),
      ['it'],
    )
    expect(served.menu).toEqual(['careerPath', 'projects'])
  })

  test('Italian is always served; the others follow their switch', () => {
    expect(toEnabledLocales({ en: false, fr: true, de: false })).toEqual([
      'it',
      'fr',
    ])
  })

  test('each text falls back field by field, never the whole record', () => {
    const snapshot = toSiteSettingsSnapshot(
      {},
      {
        it: { home: { title: 'Titolo', description: 'Descrizione' } },
        fr: { home: { title: 'Titre' } },
      },
    )
    const served = toServedSiteSettings(snapshot, ['fr', 'en', 'it'])
    expect(served.seo.home.title).toBe('Titre')
    expect(served.seo.home.description).toBe('Descrizione')
  })

  test('the image falls back to the next locale that set one', () => {
    const snapshot = toSiteSettingsSnapshot(
      {},
      { it: { home: { ogMediaId: 'media-it' } }, en: { home: {} } },
    )
    expect(
      toServedSiteSettings(snapshot, ['en', 'it']).seo.home.ogMediaId,
    ).toBe('media-it')
  })

  test('a blank text counts as not written', () => {
    const snapshot = toSiteSettingsSnapshot(
      {},
      { it: { home: { title: 'Titolo' } }, en: { home: { title: '  ' } } },
    )
    expect(toServedSiteSettings(snapshot, ['en', 'it']).seo.home.title).toBe(
      'Titolo',
    )
  })

  test('redirects are served as written when they keep every rule', () => {
    const redirects = [
      { from: '/projects/:slug', to: '/lavori/:slug', status: 301 as const },
    ]
    expect(toServedRedirects(toSiteSettingsSnapshot({ redirects }))).toEqual(
      redirects,
    )
  })

  test('a list with any problem is served empty, so nothing unsafe is applied', () => {
    expect(
      toServedRedirects(
        toSiteSettingsSnapshot({
          redirects: [
            { from: '/a', to: '/b', status: 301 },
            { from: '/c', to: 'https://other.test', status: 301 },
          ],
        }),
      ),
    ).toEqual([])
    expect(toServedRedirects(null)).toEqual([])
  })
})

describe('served addresses', () => {
  const entry = {
    kind: 'project' as const,
    key: 'bussola',
    locale: 'en' as const,
    slug: 'compass',
  }

  function toNote(slug: string, seoSlug: string): SnapshotOf<'note'> {
    return {
      collection: 'note',
      key: `note-${slug}`,
      fields: { slug, topic: 'ai', linkedProjectKeys: [] },
      content: [{ locale: 'fr', title: 'T', summary: '', body: '', seoSlug }],
    }
  }

  function toProject(key: string, seoSlug: string, isHidden = false) {
    return createProjectSnapshot(key, {
      fields: { isHidden },
      content: { seoSlug },
      locale: 'en',
    })
  }

  test('nothing is served before anything is published', () => {
    expect(toServedSlugs([], [])).toEqual([])
  })

  test('each document is served at the slug of its own copy', () => {
    expect(
      toServedSlugs(
        [toProject('bussola', 'compass'), toProject('faro', '')],
        [toNote('primo', 'first')],
      ),
    ).toEqual([
      entry,
      { kind: 'note', key: 'primo', locale: 'fr', slug: 'first' },
    ])
  })

  test('only usable addresses are served', () => {
    expect(
      toServedSlugs(
        [
          toProject('bussola', 'compass'),
          toProject('faro', 'compass'),
          toProject('ponte', 'Bad Slug'),
          toProject('molo', 'bussola'),
          toProject('nascosto', 'hidden-one', true),
        ],
        [],
      ),
    ).toEqual([entry])
  })
})
