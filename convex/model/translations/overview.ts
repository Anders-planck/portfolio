import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { readAllDraftSnapshots } from '../content/drafts'
import { type Locale, LOCALES, localeValidator } from '../content/locales'
import { collectionValidator, type Snapshot } from '../content/snapshot'
import { SOURCE_LOCALE } from './fields'
import { readAllMarkRows } from './marks'
import {
  toTranslationRows,
  toTranslationTally,
  translationTallyValidator,
} from './rows'

/** The locales the owner translates into: every site locale but the source. */
export const TRANSLATION_LOCALES: readonly Locale[] = LOCALES.filter(
  (locale) => locale !== SOURCE_LOCALE,
)

/** A locale the owner translates into (never Italian, the source). */
export const translationLocaleValidator = v.union(
  v.literal('en'),
  v.literal('fr'),
  v.literal('de'),
)

export const translationOverviewValidator = v.array(
  v.object({
    collection: collectionValidator,
    key: v.string(),
    /** The Italian title of a project, note or milestone; null for the rest. */
    title: v.union(v.string(), v.null()),
    cells: v.array(
      v.object({ locale: localeValidator, tally: translationTallyValidator }),
    ),
  }),
)
export type TranslationOverview = Infer<typeof translationOverviewValidator>

function toItalianTitle(snapshot: Snapshot): string | null {
  switch (snapshot.collection) {
    case 'project':
    case 'note':
    case 'milestone': {
      const title = snapshot.content.find(
        (record) => record.locale === SOURCE_LOCALE,
      )?.title
      return title === undefined || title.trim() === '' ? null : title
    }
    case 'profile':
    case 'page':
    case 'scene':
    case 'appearance':
    case 'siteSettings':
      return null
  }
}

/**
 * The matrix: every draft document with, for each locale it is translated
 * into, how many of its Italian fields are missing, to review, stale or
 * reviewed. Documents without Italian copy have nothing to translate and
 * are left out.
 */
export async function readTranslationOverview(
  ctx: QueryCtx,
): Promise<TranslationOverview> {
  const [snapshots, markRows] = await Promise.all([
    readAllDraftSnapshots(ctx),
    readAllMarkRows(ctx),
  ])
  return snapshots.flatMap((snapshot) => {
    const cells = TRANSLATION_LOCALES.map((locale) => {
      const marks =
        markRows.find(
          (row) =>
            row.collection === snapshot.collection &&
            row.key === snapshot.key &&
            row.locale === locale,
        )?.marks ?? []
      return {
        locale,
        tally: toTranslationTally(toTranslationRows(snapshot, locale, marks)),
      }
    })
    const hasSource = cells.some(({ tally }) => tally.total > 0)
    return hasSource
      ? [
          {
            collection: snapshot.collection,
            key: snapshot.key,
            title: toItalianTitle(snapshot),
            cells,
          },
        ]
      : []
  })
}
