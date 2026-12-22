import { describe, expect, test } from 'vitest'

import { toSiteSettingsSnapshot } from '../content/sitesettings.fixture'
import type { SnapshotOf } from '../content/snapshot'
import { createProjectSnapshot } from '../projects/projects.fixture'
import {
  toEnabledLocales,
  toRetiredSlugs,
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

  test('a redirect that breaks a rule is left out and the others are still served', () => {
    expect(
      toServedRedirects(
        toSiteSettingsSnapshot({
          redirects: [
            { from: '/a', to: '/b', status: 301 },
            { from: '/c', to: 'https://other.test', status: 301 },
            { from: '/d', to: '/e', status: 302 },
          ],
        }),
      ),
    ).toEqual([
      { from: '/a', to: '/b', status: 301 },
      { from: '/d', to: '/e', status: 302 },
    ])
    expect(toServedRedirects(null)).toEqual([])
  })

  test('a list over the limit is served empty', () => {
    const redirects = Array.from({ length: 201 }, (_, position) => ({
      from: `/old-${String(position)}`,
      to: '/new',
      status: 301 as const,
    }))
    expect(toServedRedirects(toSiteSettingsSnapshot({ redirects }))).toEqual([])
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

describe('retired addresses', () => {
  function toNote(
    key: string,
    slug: string,
    seoSlug: string,
  ): SnapshotOf<'note'> {
    return {
      collection: 'note',
      key,
      fields: { slug, topic: 'ai', linkedProjectKeys: [] },
      content: [{ locale: 'fr', title: 'T', summary: '', body: '', seoSlug }],
    }
  }

  function toProject(key: string, seoSlug: string) {
    return createProjectSnapshot(key, {
      fields: { isHidden: false },
      content: { seoSlug },
      locale: 'en',
    })
  }

  test('an address a live project had before is retired, once', () => {
    const live = [toProject('bussola', 'compass')]
    const history = [
      toProject('bussola', 'old-compass'),
      toProject('bussola', 'old-compass'),
      toProject('bussola', 'compass'),
    ]
    expect(toRetiredSlugs(live, [], history)).toEqual([
      { kind: 'project', key: 'bussola', locale: 'en', slug: 'old-compass' },
    ])
  })

  test('an address that another live document holds now is not retired', () => {
    const live = [toProject('bussola', 'compass'), toProject('faro', 'beacon')]
    const history = [toProject('bussola', 'beacon')]
    expect(toRetiredSlugs(live, [], history)).toEqual([])
  })

  test('an address that is now another document key is not retired', () => {
    const live = [toProject('bussola', 'compass'), toProject('faro', '')]
    const history = [toProject('bussola', 'faro')]
    expect(toRetiredSlugs(live, [], history)).toEqual([])
  })

  test('a document that is no longer live has no retired addresses', () => {
    expect(toRetiredSlugs([], [], [toProject('gone', 'old-gone')])).toEqual([])
  })

  test('a note keeps its retired address under its live slug', () => {
    const live = [toNote('note-key', 'primo', 'first')]
    const history = [toNote('note-key', 'vecchio', 'older')]
    expect(toRetiredSlugs([], live, history)).toEqual([
      { kind: 'note', key: 'primo', locale: 'fr', slug: 'older' },
    ])
  })

  test('a malformed old address is left out', () => {
    const live = [toProject('bussola', 'compass')]
    expect(
      toRetiredSlugs(live, [], [toProject('bussola', 'Bad Slug')]),
    ).toEqual([])
  })
})

describe('indexing switches and menu labels', () => {
  test('before anything is published the sitemap and Person data are on', () => {
    const served = toServedSiteSettings(null, ['it'])
    expect(served.isSitemapEnabled).toBe(true)
    expect(served.isPersonDataEnabled).toBe(true)
    expect(served.labels).toEqual({
      projects: '',
      notes: '',
      careerPath: '',
      cv: '',
    })
  })

  test('menu labels are served for the page’s own language only', () => {
    const snapshot = toSiteSettingsSnapshot(
      {},
      {
        it: {
          labels: { projects: 'Progetti', notes: '', careerPath: '', cv: 'CV' },
        },
      },
    )
    expect(toServedSiteSettings(snapshot, ['it']).labels.projects).toBe(
      'Progetti',
    )
    // English has its own built-in word: the Italian rename never covers it.
    expect(toServedSiteSettings(snapshot, ['en', 'it']).labels.projects).toBe(
      '',
    )
  })
})
