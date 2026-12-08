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
      label: CELL_COPY.someMissing(String(tally.missing)),
    }
  }
  if (tally.stale > 0) {
    return { state: 'stale', label: CELL_COPY.stale(String(tally.stale)) }
  }
  if (tally.toReview > 0) {
    return {
      state: 'to-review',
      label: CELL_COPY.toReview(String(tally.toReview)),
    }
  }
  return { state: 'reviewed', label: CELL_COPY.allReviewed }
}

/** How the matrix and the editor name a document: its kind and Italian title. */
export function toContentLabel({
  collection,
  title,
}: Pick<TranslationOverviewRow, 'collection' | 'title'>): string {
  const kind = MATRIX_COPY.collections[collection]
  switch (collection) {
    case 'profile':
    case 'page':
    case 'scene':
    case 'appearance':
    case 'siteSettings':
      return kind
    case 'project':
    case 'note':
    case 'milestone':
      return MATRIX_COPY.named(kind, title ?? MATRIX_COPY.untitled)
  }
}
