import type { MutationCtx, QueryCtx } from '../../_generated/server'
import type { Locale } from '../content/locales'
import type { DocumentRef } from '../content/snapshot'
import type { TranslationMark } from './status'
import { MAX_MARK_ROWS } from './tables'

/** The marks row of one document in one locale, or null. */
function findMarksRow(ctx: QueryCtx, ref: DocumentRef, locale: Locale) {
  return ctx.db
    .query('translationMarks')
    .withIndex('by_document_and_locale', (query) =>
      query
        .eq('collection', ref.collection)
        .eq('key', ref.key)
        .eq('locale', locale),
    )
    .unique()
}

export async function readMarks(
  ctx: QueryCtx,
  ref: DocumentRef,
  locale: Locale,
): Promise<TranslationMark[]> {
  return (await findMarksRow(ctx, ref, locale))?.marks ?? []
}

/** Every marks row, for the matrix (documents x locales stay far below the cap). */
export function readAllMarkRows(ctx: QueryCtx) {
  return ctx.db.query('translationMarks').take(MAX_MARK_ROWS)
}

/**
 * Records `marks` for a document in a locale: a mark replaces the earlier
 * one of the same field, the other fields keep theirs.
 */
export async function writeMarks(
  ctx: MutationCtx,
  target: DocumentRef & { locale: Locale },
  marks: readonly TranslationMark[],
  now: number,
): Promise<void> {
  const row = await findMarksRow(ctx, target, target.locale)
  const fields = new Set(marks.map((mark) => mark.field))
  const kept = (row?.marks ?? []).filter((mark) => !fields.has(mark.field))
  const next = { marks: [...kept, ...marks], updatedAt: now }
  if (row === null) {
    await ctx.db.insert('translationMarks', {
      collection: target.collection,
      key: target.key,
      locale: target.locale,
      ...next,
    })
    return
  }
  await ctx.db.patch(row._id, next)
}

/**
 * Puts a field's mark back as it was: `mark` replaces the current one, null
 * means the field had none, so the current one is dropped.
 */
export async function restoreMark(
  ctx: MutationCtx,
  target: { document: DocumentRef; locale: Locale; field: string },
  mark: TranslationMark | null,
  now: number,
): Promise<void> {
  const { document, locale, field } = target
  if (mark !== null) {
    await writeMarks(ctx, { ...document, locale }, [mark], now)
    return
  }
  const row = await findMarksRow(ctx, document, locale)
  if (row !== null) {
    await ctx.db.patch(row._id, {
      marks: row.marks.filter((existing) => existing.field !== field),
      updatedAt: now,
    })
  }
}
