import type {
  MediaEntry,
  MediaUsage,
} from '../../entities/media/media-library-query-options'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { type Locale, LOCALES } from '../../shared/i18n/locale'
import type { CmsTone } from '../../shared/ui/cms/cms-status'

const { list: LIST_COPY, usage: USAGE_COPY } = CMS_MEDIA_MESSAGES

const NUMBER = new Intl.NumberFormat('it', { maximumFractionDigits: 0 })

/** Size, and pixels for an image: `240 KB · 1440 × 900`. */
export function toMediaDetails(entry: MediaEntry) {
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
  const { collection, key, field, title, locale, state } = usage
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
    detail: [language, USAGE_COPY.states[state]].join(' · '),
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

/** The row's second line: the first place, and how many more there are. */
export function toUsageSummary(usages: readonly MediaUsage[]) {
  const places = toUsagePlaces(usages)
  const [first, ...others] = places.values()
  if (first === undefined) {
    return LIST_COPY.unused
  }
  return others.length === 0
    ? first
    : `${first} ${LIST_COPY.moreUses(others.length)}`
}

/** The languages of an image whose alt still waits to be read. */
function toReviewLocales({ alts }: MediaEntry): Locale[] {
  return LOCALES.filter((locale) =>
    alts.some(
      (record) =>
        record.locale === locale && record.reviewState === 'to-review',
    ),
  )
}

function toCodes(locales: readonly Locale[]) {
  return locales.map((locale) => locale.toUpperCase()).join(', ')
}

/** Missing alt blocks publish, so it wins over alt still to review. */
export function toAltStatus(entry: MediaEntry): {
  tone: CmsTone
  label: string
} {
  const { kind, missingAltLocales } = entry
  if (kind === 'file') {
    return { tone: 'muted', label: LIST_COPY.altNotNeeded }
  }
  if (missingAltLocales.length > 0) {
    const isItalianOnly = missingAltLocales.join() === 'it'
    return {
      tone: 'err',
      label: isItalianOnly
        ? LIST_COPY.missingItalian
        : LIST_COPY.missing(toCodes(missingAltLocales)),
    }
  }
  const toReview = toReviewLocales(entry)
  return toReview.length > 0
    ? { tone: 'warn', label: LIST_COPY.toReview(toCodes(toReview)) }
    : { tone: 'ok', label: LIST_COPY.complete }
}
