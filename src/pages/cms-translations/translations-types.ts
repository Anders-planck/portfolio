import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'

/** The matrix: every draft document with its translation tally per locale. */
export type TranslationOverview = FunctionReturnType<
  typeof api.translations.getOverview
>
export type TranslationOverviewRow = TranslationOverview[number]
export type TranslationTally = TranslationOverviewRow['cells'][number]['tally']

/** A locale the owner translates into (never Italian, the source). */
export type TranslationLocale = Exclude<
  TranslationOverviewRow['cells'][number]['locale'],
  'it'
>

type TranslationDocument = FunctionReturnType<
  typeof api.translations.getDocument
>
export type ReadyTranslationDocument = Extract<
  TranslationDocument,
  { status: 'ready' }
>
export type TranslationRow = ReadyTranslationDocument['rows'][number]

export type TranslationReviewOutcome = FunctionReturnType<
  typeof api.translations.markReviewed
>

export type TranslationSaveOutcome = FunctionReturnType<
  typeof api.translations.saveText
>

export type GlossaryEntry = FunctionReturnType<
  typeof api.translations.listGlossaryTerms
>[number]
export type GlossarySaveOutcome = FunctionReturnType<
  typeof api.translations.saveGlossaryEntry
>

/** The document and locale the owner opened side by side. */
export interface TranslationTarget {
  document: { collection: TranslationOverviewRow['collection']; key: string }
  locale: TranslationLocale
}
