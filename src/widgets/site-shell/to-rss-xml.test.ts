import { describe, expect, test } from 'vitest'

import { NOTE_CARD, toPlainRuns } from '../../entities/note/note.fixture'
import type { NoteCard } from '../../entities/note/note-query-options'
import { DEFAULT_SITE_SETTINGS } from '../../entities/site-settings/site-settings-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toRssXml } from './to-rss-xml'

const PRODUCTION = {
  canonicalOrigin: 'https://example.test',
  isIndexable: true,
}
const PREVIEW = { canonicalOrigin: 'https://preview.test', isIndexable: false }

const NEWER: NoteCard = {
  ...NOTE_CARD,
  translations: [
    {
      locale: 'it',
      title: toPlainRuns('Tipi & <regole>'),
      summary: toPlainRuns('Una "sintesi"\u0007.'),
      readingMinutes: 3,
    },
    {
      locale: 'fr',
      title: toPlainRuns('Types et règles'),
      summary: [],
      readingMinutes: 3,
    },
  ],
}

const OLDER: NoteCard = {
  ...NOTE_CARD,
  key: 'note-older',
  slug: 'vecchia',
  publishedAt: Date.UTC(2026, 0, 2, 9),
}

function toFeed(
  locale: Locale,
  { cards = [NEWER, OLDER], siteOrigin = PRODUCTION } = {},
) {
  return toRssXml({
    cards,
    siteOrigin,
    locale,
    settings: {
      ...DEFAULT_SITE_SETTINGS,
      slugs: [{ kind: 'note', key: 'vecchia', locale: 'fr', slug: 'ancienne' }],
    },
  })
}

describe('the notes feed', () => {
  test('is an RSS 2.0 channel of its language, linking the Note list', () => {
    const xml = toFeed('en')

    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss /)
    expect(xml).toContain('<rss version="2.0">')
    expect(xml).toContain('<title>Notes · Anders Planck</title>')
    expect(xml).toContain('<link>https://example.test/en/note</link>')
    expect(xml).toContain('<language>en</language>')
  })

  test('lists the notes in the order given, newest first, with their dates', () => {
    const xml = toFeed('it')

    expect(xml.indexOf('Tipi')).toBeLessThan(xml.indexOf('/note/vecchia'))
    expect(xml).toContain('<pubDate>Fri, 02 Jan 2026 09:00:00 GMT</pubDate>')
  })

  test('escapes the stored text and drops characters XML forbids', () => {
    const xml = toFeed('it')

    expect(xml).toContain('<title>Tipi &amp; &lt;regole&gt;</title>')
    expect(xml).toContain('<description>Una &quot;sintesi&quot;.</description>')
  })

  test('a missing field falls back to Italian on its own, as on the pages', () => {
    const xml = toFeed('fr')

    expect(xml).toContain('<title>Types et règles</title>')
    expect(xml).toContain('<description>Una &quot;sintesi&quot;.</description>')
  })

  test('links the address of the language and keeps the guid on the key', () => {
    const xml = toFeed('fr')

    expect(xml).toContain('<link>https://example.test/fr/note/ancienne</link>')
    expect(xml).toContain(
      '<guid isPermaLink="false">https://example.test/fr/note/note-older</guid>',
    )
  })

  test('with nothing published the channel has no items', () => {
    const xml = toFeed('it', { cards: [] })

    expect(xml).toContain('</channel>')
    expect(xml).not.toContain('<item>')
  })

  test('off the production host the channel is empty, as the sitemap is', () => {
    expect(toFeed('it', { siteOrigin: PREVIEW })).not.toContain('<item>')
  })
})
