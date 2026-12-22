import { describe, expect, test } from 'vitest'

import { toRobotsTxt, toSitemapXml } from './to-sitemap-xml'

const PRODUCTION = {
  canonicalOrigin: 'https://example.test',
  isIndexable: true,
}
const PREVIEW = { canonicalOrigin: 'https://preview.test', isIndexable: false }
const ENTRIES = {
  locales: ['it', 'en'],
  sections: ['projects', 'careerPath'],
  projects: ['bussola'],
  notes: ['agenti & test'],
  slugs: [{ kind: 'project', key: 'bussola', locale: 'en', slug: 'compass' }],
} as const

describe('sitemap', () => {
  const xml = toSitemapXml(ENTRIES, PRODUCTION)

  test('lists each shown page in each language the owner keeps on', () => {
    expect(xml).toContain('<loc>https://example.test/</loc>')
    expect(xml).toContain('<loc>https://example.test/en/lavori</loc>')
    expect(xml).toContain('<loc>https://example.test/lavori/bussola</loc>')
    expect(xml).toContain('<loc>https://example.test/en/percorso</loc>')
    expect(xml).not.toContain('/fr')
  })

  test('a hidden section is not listed', () => {
    expect(xml).not.toContain('/note</loc>')
  })

  test('every url carries its hreflang alternates and x-default', () => {
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="en" href="https://example.test/en/lavori/compass"/>',
    )
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="x-default" href="https://example.test/lavori/bussola"/>',
    )
  })

  test('a project the owner named in a language is listed under that name there', () => {
    expect(xml).toContain('<loc>https://example.test/en/lavori/compass</loc>')
    expect(xml).not.toContain('/en/lavori/bussola')
  })

  test('a slug is encoded, then escaped, so it cannot break the document', () => {
    expect(xml).toContain('/note/agenti%20%26%20test</loc>')
    expect(xml).not.toContain('agenti & test')
  })

  test('off the production host the sitemap is empty', () => {
    expect(toSitemapXml(ENTRIES, PREVIEW)).not.toContain('<url>')
  })
})

describe('robots', () => {
  test('production lets crawlers in, except the CMS, and names the sitemap', () => {
    expect(toRobotsTxt(PRODUCTION, { hasSitemap: true })).toBe(
      'User-agent: *\nDisallow: /cms\nAllow: /\n\nSitemap: https://example.test/sitemap.xml\n',
    )
  })

  test('anywhere else nothing is indexed', () => {
    expect(toRobotsTxt(PREVIEW, { hasSitemap: true })).toBe(
      'User-agent: *\nDisallow: /\n',
    )
  })

  test('with the sitemap switched off robots does not name it', () => {
    expect(toRobotsTxt(PRODUCTION, { hasSitemap: false })).toBe(
      'User-agent: *\nDisallow: /cms\nAllow: /\n',
    )
  })
})
