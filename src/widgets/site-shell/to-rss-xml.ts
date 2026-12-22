import type { NoteCard } from '../../entities/note/note-query-options'
import { pickNoteCardTranslation } from '../../entities/note/pick-note-translation'
import { toPlainTextFromNoteRuns } from '../../entities/note/to-plain-text-from-note-runs'
import { toPathOfDocument } from '../../entities/site-settings/localized-address'
import type { SiteSettings } from '../../entities/site-settings/site-settings-query-options'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import type { SiteOrigin } from './site-origin'
import { toSeoCopy } from './to-seo-copy'
import { escapeXml } from './to-sitemap-xml'

interface Feed {
  cards: readonly NoteCard[]
  settings: SiteSettings
  siteOrigin: SiteOrigin
  locale: Locale
}

/** XML 1.0 forbids control characters other than tab and line breaks. */
const FORBIDDEN_CHARACTERS = /[^\P{Cc}\t\n\r]/gu

function toXmlText(text: string): string {
  return escapeXml(text.replaceAll(FORBIDDEN_CHARACTERS, ''))
}

function toItemElements(
  card: NoteCard,
  { settings, siteOrigin, locale }: Feed,
): string[] {
  const picked = pickNoteCardTranslation(card.translations, locale)
  if (picked.kind === 'missing') {
    return []
  }
  const { metricUnavailable } = toMessagesFromLocale(locale).notes
  const title = toPlainTextFromNoteRuns(picked.content.title, metricUnavailable)
  const summary = toPlainTextFromNoteRuns(
    picked.content.summary,
    metricUnavailable,
  )
  const toUrl = (path: string) =>
    toXmlText(
      `${siteOrigin.canonicalOrigin}${toPathnameInLocale(path, locale)}`,
    )
  const link = toUrl(
    toPathOfDocument(settings.slugs, { kind: 'note', key: card.slug }, locale),
  )
  return [
    [
      '    <item>',
      `      <title>${toXmlText(title)}</title>`,
      `      <link>${link}</link>`,
      // The note's key, not its address: renaming a slug is not a new note.
      `      <guid isPermaLink="false">${toUrl(`/note/${card.key}`)}</guid>`,
      `      <pubDate>${new Date(card.publishedAt).toUTCString()}</pubDate>`,
      ...(summary === ''
        ? []
        : [`      <description>${toXmlText(summary)}</description>`]),
      '    </item>',
    ].join('\n'),
  ]
}

/**
 * The RSS 2.0 feed of the published notes in one language, in the order
 * given (newest first). Off the production host it is empty, as the sitemap is.
 */
export function toRssXml(feed: Feed): string {
  const { cards, settings, siteOrigin, locale } = feed
  const { notes, site } = toMessagesFromLocale(locale)
  const { title, description } = toSeoCopy(
    { title: `${notes.title} · ${site.name}`, description: notes.intro },
    { entry: settings.seo.notes, siteOrigin },
  )
  const items = siteOrigin.isIndexable
    ? cards.flatMap((card) => toItemElements(card, feed))
    : []
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '  <channel>',
    `    <title>${toXmlText(title)}</title>`,
    `    <link>${toXmlText(`${siteOrigin.canonicalOrigin}${toPathnameInLocale('/note', locale)}`)}</link>`,
    `    <description>${toXmlText(description)}</description>`,
    `    <language>${locale}</language>`,
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n')
}
