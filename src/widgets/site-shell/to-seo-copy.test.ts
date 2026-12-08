import { describe, expect, test } from 'vitest'

import type { SeoEntry } from '../../entities/site-settings/site-settings-query-options'
import { toOgImageMeta, toSeoCopy } from './to-seo-copy'

const SITE_ORIGIN = {
  canonicalOrigin: 'https://example.test',
  isIndexable: true,
}
const BUILT_IN = { title: 'Built-in', description: 'Built-in text' }

function seo(entry: Partial<SeoEntry>, extra = {}) {
  return {
    entry: { title: '', description: '', ogImage: null, ...entry },
    siteOrigin: SITE_ORIGIN,
    ...extra,
  }
}

describe('SEO copy', () => {
  test('without published SEO the page keeps its copy', () => {
    expect(toSeoCopy(BUILT_IN, undefined)).toEqual(BUILT_IN)
    expect(toSeoCopy(BUILT_IN, seo({}))).toEqual(BUILT_IN)
  })

  test('a written title or description replaces the built-in one, each on its own', () => {
    expect(toSeoCopy(BUILT_IN, seo({ title: 'Written' }))).toEqual({
      title: 'Written',
      description: 'Built-in text',
    })
  })

  test('{title} becomes the title of the page in a template', () => {
    expect(
      toSeoCopy(
        BUILT_IN,
        seo({ title: '{title} · Anders Planck' }, { subject: 'Bussola' }),
      ).title,
    ).toBe('Bussola · Anders Planck')
  })

  test('text the page writes itself is not replaced by the template', () => {
    expect(
      toSeoCopy(
        BUILT_IN,
        seo(
          { title: 'Template', description: 'Template text' },
          { hasOwn: { title: true } },
        ),
      ),
    ).toEqual({ title: 'Built-in', description: 'Template text' })
  })
})

describe('Open Graph image', () => {
  const image = (url: string, alt = 'A cover') => seo({ ogImage: { url, alt } })

  test('a path on the media host gets the site origin; the alt goes with it', () => {
    expect(toOgImageMeta(image('/media/cover.jpg'))).toEqual([
      { property: 'og:image', content: 'https://example.test/media/cover.jpg' },
      { property: 'og:image:alt', content: 'A cover' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ])
  })

  test('an https address is linked as it is, with no alt tag when there is no alt', () => {
    expect(toOgImageMeta(image('https://cdn.test/a.jpg', ''))).toEqual([
      { property: 'og:image', content: 'https://cdn.test/a.jpg' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ])
  })

  test.each(['javascript:run(1)', '//other.test/a.jpg', 'data:text/html,x'])(
    'the address %s is never linked',
    (url) => {
      expect(toOgImageMeta(image(url))).toEqual([])
    },
  )

  test('a page without an image has no image meta', () => {
    expect(toOgImageMeta(seo({}))).toEqual([])
    expect(toOgImageMeta(undefined)).toEqual([])
  })

  test('a title with a dollar sign in it stays as written in the template', () => {
    expect(
      toSeoCopy(
        BUILT_IN,
        seo(
          { title: '{title} · Anders Planck' },
          { subject: "Costs $& $1 $'" },
        ),
      ).title,
    ).toBe("Costs $& $1 $' · Anders Planck")
  })
})
