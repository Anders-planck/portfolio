import type { Locale } from '../content/locales'
import SEED_REVIEW_TABLE from './review.json'

/**
 * The review table: every text the seed publishes, by document and field,
 * in Italian and in each translated locale. `seed.translations.test.ts`
 * generates it from what a fresh seed publishes and fails when it no longer
 * matches, so it is the seed's copy field by field, and the table the owner
 * reads (ADR 0006). What the owner approved is `approved.json`, which no
 * test writes (`approved.ts`).
 */

export type SeedTranslatedLocale = 'en' | 'fr' | 'de'

export const SEED_TRANSLATED_LOCALES: readonly SeedTranslatedLocale[] = [
  'en',
  'fr',
  'de',
] satisfies readonly Exclude<Locale, 'it'>[]

export interface SeedReviewRow extends Record<SeedTranslatedLocale, string> {
  document: string
  field: string
  it: string
}

const ROWS: readonly SeedReviewRow[] = SEED_REVIEW_TABLE

/** The rows of one document, by its path (`project/sdk`). */
export function readSeedReviewRows(path: string): readonly SeedReviewRow[] {
  return ROWS.filter(({ document }) => document === path)
}
