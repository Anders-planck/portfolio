import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationOverviewRow,
  TranslationRow,
  TranslationTally,
} from './translations-types'

const { cell: CELL_COPY, matrix: MATRIX_COPY } = TRANSLATIONS_MESSAGES

/** What a matrix cell says about one locale of one document. */
export interface TranslationCell {
  state: TranslationRow['state'] | 'none'
  label: string
}

/**
 * The most urgent thing to say about a locale of a document: what is
 * missing, then what the Italian outgrew, then what nobody reviewed.
 */
export function toTranslationCell(tally: TranslationTally): TranslationCell {
  if (tally.total === 0) {
    return { state: 'none', label: MATRIX_COPY.noFields }
  }
  if (tally.missing === tally.total) {
    return { state: 'missing', label: CELL_COPY.allMissing }
  }
  if (tally.missing > 0) {
    return {
      state: 'missing',
      label: CELL_COPY.someMissing(tally.missing),
    }
  }
  if (tally.stale > 0) {
    return { state: 'stale', label: CELL_COPY.stale(tally.stale) }
  }
  if (tally.toReview > 0) {
    return {
      state: 'to-review',
      label: CELL_COPY.toReview(tally.toReview),
    }
  }
  return { state: 'reviewed', label: CELL_COPY.allReviewed }
}

/** How each state looks: in the legend, on a token and in a cell. */
export const STATE_LOOKS = {
  reviewed: {
    tone: 'ok',
    color: 'green',
    cell: 'bg-success-muted text-on-success-muted',
  },
  'to-review': {
    tone: 'warn',
    color: 'yellow',
    cell: 'bg-warning-muted text-on-warning-muted',
  },
  stale: {
    tone: 'info',
    color: 'blue',
    cell: 'bg-info-muted text-on-info-muted',
  },
  missing: { tone: 'muted', color: 'default', cell: 'bg-muted text-secondary' },
} as const

/** A document's texts in one locale, counted by state. */
export function toTally(rows: readonly TranslationRow[]): TranslationTally {
  const count = (state: TranslationRow['state']) =>
    rows.filter((row) => row.state === state).length
  return {
    total: rows.length,
    missing: count('missing'),
    toReview: count('to-review'),
    stale: count('stale'),
    reviewed: count('reviewed'),
  }
}

/** What the panel says under a document's name: its most urgent texts. */
export function toTallySummary(tally: TranslationTally): string {
  const { summary } = TRANSLATIONS_MESSAGES
  if (tally.missing > 0) {
    return summary.missing(tally.missing)
  }
  if (tally.stale > 0) {
    return summary.stale(tally.stale)
  }
  return tally.toReview > 0
    ? summary.toReview(tally.toReview)
    : summary.reviewed
}

/** A document's Italian title, and its kind where the title is its own. */
export function toContentName({
  collection,
  title,
}: Pick<TranslationOverviewRow, 'collection' | 'title'>): {
  name: string
  kind: string | null
} {
  const kind = MATRIX_COPY.collections[collection]
  switch (collection) {
    case 'profile':
    case 'page':
    case 'scene':
    case 'appearance':
    case 'siteSettings':
      return { name: kind, kind: null }
    case 'project':
    case 'note':
    case 'milestone':
      return { name: title ?? MATRIX_COPY.untitled, kind }
  }
}

/** How the matrix and the editor name a document: its kind and Italian title. */
export function toContentLabel(
  row: Pick<TranslationOverviewRow, 'collection' | 'title'>,
): string {
  const { name, kind } = toContentName(row)
  return kind === null ? name : MATRIX_COPY.named(kind, name)
}
