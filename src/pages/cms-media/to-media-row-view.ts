import type {
  MediaEntry,
  MediaUsage,
} from '../../entities/media/media-library-query-options'
import { toUsagePlaces } from '../../entities/media/to-media-labels'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { type Locale, LOCALES } from '../../shared/i18n/locale'
import type { CmsTone } from '../../shared/ui/cms/cms-status'

const LIST_COPY = CMS_MEDIA_MESSAGES.list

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
