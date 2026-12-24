import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import type { MediaEntry, MediaUsage } from './media-library-query-options'

/** How the CMS names a media's file and the places it is used (Media, Pubblica). */

const USAGE_COPY = CMS_MEDIA_MESSAGES.usage

const NUMBER = new Intl.NumberFormat('it', { maximumFractionDigits: 0 })
const DAY = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' })
const TIME = new Intl.DateTimeFormat('it-IT', {
  hour: '2-digit',
  minute: '2-digit',
})

/** Size, and pixels for an image: `240 KB · 1440 × 900`. */
export function toMediaDetails(
  entry: Pick<MediaEntry, 'bytes' | 'widthPx' | 'heightPx'>,
) {
  const size = `${NUMBER.format(Math.max(1, Math.round(entry.bytes / 1000)))} KB`
  return entry.widthPx === null || entry.heightPx === null
    ? size
    : `${size} · ${String(entry.widthPx)} × ${String(entry.heightPx)}`
}

/** Field labels by field path; a path without one is shown as it is. */
const FIELD_LABELS: Readonly<Record<string, string>> = USAGE_COPY.fields
const SEO_PAGE_NAMES: Readonly<Record<string, string>> =
  CMS_SITE_SETTINGS_MESSAGES.pages

/** One use: the document, and the field, language and version of it. */
export function toUsageView(usage: MediaUsage) {
  const { collection, key, field, title, locale, state, scheduledAt } = usage
  // A share image is named by its page, as the site's visitors know it.
  const page = /^seo\.(\w+)\.ogMediaId$/.exec(field)?.[1]
  const collectionName = USAGE_COPY.collections[collection]
  const name =
    page !== undefined
      ? (SEO_PAGE_NAMES[page] ?? page)
      : collection === 'profile'
        ? collectionName
        : (title ?? `${collectionName} ${key}`)
  const label =
    page === undefined ? (FIELD_LABELS[field] ?? field) : USAGE_COPY.shareImage
  const language = locale === null ? label : `${label} ${locale.toUpperCase()}`
  return {
    name,
    field: label,
    detail: [
      language,
      state === 'scheduled'
        ? USAGE_COPY.goesOut(
            DAY.format(scheduledAt ?? 0),
            TIME.format(scheduledAt ?? 0),
          )
        : USAGE_COPY.states[state],
    ].join(' · '),
  }
}

/**
 * The places a media is used, each named: a draft and its live version, or
 * two languages, are one place.
 */
export function toUsagePlaces(usages: readonly MediaUsage[]) {
  return new Map(
    usages.map((usage) => {
      const { name, field } = toUsageView(usage)
      return [
        `${usage.collection} ${usage.key} ${usage.field}`,
        `${name} · ${field}`,
      ]
    }),
  )
}
