import { describe, expect, test } from 'vitest'

import { api } from './_generated/api'
import {
  EMPTY_SEO_ENTRY,
  EMPTY_SITE_SETTINGS_CONTENT_FIELDS,
  type SeoPage,
  type SiteSettingsFields,
} from './model/content/sitesettings'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'

const KEY = 'site'

function saveFields(
  backend: SignedInBackend,
  fields: Partial<SiteSettingsFields>,
) {
  return backend.mutation(api.content.saveDraft, {
    edit: { collection: 'siteSettings', key: KEY, fields },
  })
}

function saveSeo(
  backend: SignedInBackend,
  locale: 'it' | 'en' | 'fr' | 'de',
  page: SeoPage,
  entry: Partial<typeof EMPTY_SEO_ENTRY>,
) {
  return backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'siteSettings',
      key: KEY,
      localeEdit: {
        locale,
        content: {
          seo: {
            ...EMPTY_SITE_SETTINGS_CONTENT_FIELDS.seo,
            [page]: { ...EMPTY_SEO_ENTRY, ...entry },
          },
        },
      },
    },
  })
}

async function publishSettings(backend: SignedInBackend, revision: number) {
  return backend.mutation(api.content.publish, {
    selection: [{ collection: 'siteSettings', key: KEY, revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
}

describe('site settings', () => {
  test('before anything is published the site is served as built', async () => {
    const backend = await createOwnerBackend()
    const served = await backend.query(api.siteSettings.getPublished, {
      locales: ['it'],
    })
    expect(served.menu).toEqual(['projects', 'notes', 'careerPath'])
    expect(served.enabledLocales).toEqual(['it', 'en', 'fr', 'de'])
    expect(served.seo.home).toEqual({
      title: '',
      description: '',
      ogImage: null,
    })
    expect(served.slugs).toEqual([])
    expect(await backend.query(api.siteSettings.getRedirects, {})).toEqual([])
  })

  test('a draft is not served until published; then menu, locales and SEO are', async () => {
    const backend = await createOwnerBackend()
    await saveFields(backend, {
      menu: [
        { section: 'careerPath', isVisible: true },
        { section: 'projects', isVisible: true },
        { section: 'notes', isVisible: false },
      ],
      locales: { en: true, fr: false, de: false },
    })
    await saveSeo(backend, 'it', 'home', {
      title: 'Titolo italiano',
      description: 'Descrizione italiana',
    })
    const { revision } = await saveSeo(backend, 'en', 'home', {
      title: 'English title',
    })
    const before = await backend.query(api.siteSettings.getPublished, {
      locales: ['en', 'it'],
    })
    expect(before.menu).toEqual(['projects', 'notes', 'careerPath'])

    const outcome = await publishSettings(backend, revision)
    expect(outcome.status).toBe('published')
    const served = await backend.query(api.siteSettings.getPublished, {
      locales: ['en', 'it'],
    })
    expect(served.menu).toEqual(['careerPath', 'projects'])
    expect(served.enabledLocales).toEqual(['it', 'en'])
    expect(served.seo.home.title).toBe('English title')
    expect(served.seo.home.description).toBe('Descrizione italiana')
  })
})

describe('site settings that must not go live', () => {
  test('a redirect to another site blocks the publish and is never served', async () => {
    const backend = await createOwnerBackend()
    const { revision } = await saveFields(backend, {
      redirects: [{ from: '/old', to: 'https://other.test/x', status: 301 }],
    })
    const outcome = await publishSettings(backend, revision)
    expect(outcome.status).toBe('blocked')
    expect(
      outcome.status === 'blocked' && outcome.findings.map(({ rule }) => rule),
    ).toEqual(['redirect-address'])
    expect(await backend.query(api.siteSettings.getRedirects, {})).toEqual([])
  })

  test('redirects that keep every rule are served once published', async () => {
    const backend = await createOwnerBackend()
    const redirects = [
      { from: '/projects/:slug', to: '/lavori/:slug', status: 301 as const },
    ]
    const { revision } = await saveFields(backend, { redirects })
    await publishSettings(backend, revision)
    expect(await backend.query(api.siteSettings.getRedirects, {})).toEqual(
      redirects,
    )
  })

  test('a title that holds braces outside a template blocks the publish', async () => {
    const backend = await createOwnerBackend()
    const { revision } = await saveSeo(backend, 'it', 'home', {
      title: '{title} · Anders Planck',
    })
    const outcome = await publishSettings(backend, revision)
    expect(outcome.status).toBe('blocked')
  })

  test('an image that is not in the media library blocks the publish', async () => {
    const backend = await createOwnerBackend()
    const { revision } = await saveSeo(backend, 'it', 'home', {
      ogMediaId: 'not-a-media-id',
    })
    const outcome = await publishSettings(backend, revision)
    expect(outcome.status).toBe('blocked')
  })

  test('a menu without its three sections cannot be saved', async () => {
    const backend = await createOwnerBackend()
    await expect(
      saveFields(backend, {
        menu: [{ section: 'projects', isVisible: true }],
      }),
    ).rejects.toThrow('out of their limits')
  })

  test('more than 200 redirects cannot be saved', async () => {
    const backend = await createOwnerBackend()
    await expect(
      saveFields(backend, {
        redirects: Array.from({ length: 201 }, (_, index) => ({
          from: `/old-${String(index)}`,
          to: '/new',
          status: 301 as const,
        })),
      }),
    ).rejects.toThrow('out of their limits')
  })

  test('an SEO text past its cap cannot be saved', async () => {
    const backend = await createOwnerBackend()
    await expect(
      saveSeo(backend, 'it', 'home', { title: 'x'.repeat(161) }),
    ).rejects.toThrow('out of their limits')
  })

  test('the served settings need the page locale', async () => {
    const backend = await createOwnerBackend()
    await expect(
      backend.query(api.siteSettings.getPublished, { locales: [] }),
    ).rejects.toThrow('page locale')
  })

  test('the editor limits are read by the owner', async () => {
    const backend = await createOwnerBackend()
    expect(await backend.query(api.siteSettings.getEditorLimits, {})).toEqual({
      redirects: 200,
      redirectAddress: 300,
      slugs: 200,
      slugLength: 64,
      seoTitle: 160,
      seoDescription: 400,
      advisedTitle: 70,
      advisedDescription: 155,
    })
  })
})

describe('addresses per language', () => {
  test('the addresses the owner publishes are served, the ones that clash block', async () => {
    const backend = await createOwnerBackend()
    const entry = {
      kind: 'project' as const,
      key: 'bussola',
      locale: 'en' as const,
      slug: 'compass',
    }
    const blocked = await saveFields(backend, {
      localizedSlugs: [entry, { ...entry, key: 'faro' }],
    })
    const outcome = await publishSettings(backend, blocked.revision)
    expect(outcome.status).toBe('blocked')
    expect(
      (await backend.query(api.siteSettings.getPublished, { locales: ['it'] }))
        .slugs,
    ).toEqual([])

    const { revision } = await saveFields(backend, {
      localizedSlugs: [entry],
    })
    await publishSettings(backend, revision)
    expect(
      (await backend.query(api.siteSettings.getPublished, { locales: ['it'] }))
        .slugs,
    ).toEqual([entry])
  })
})
