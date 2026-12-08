import type { Doc } from '../../_generated/dataModel'
import type { MutationCtx } from '../../_generated/server'
import { restoreAltBeforeAi, saveAcceptedAiAlt } from '../media/alts'
import { SOURCE_LOCALE } from '../translations/fields'
import { readMarks, restoreMark, writeMarks } from '../translations/marks'
import { toTextHash, type TranslationMark } from '../translations/status'
import { isTranslationMode } from './modes'

/**
 * What accepting a proposal does on the server beyond the decision, and what
 * undoing it takes back (README): a translation's "da rivedere" mark, an
 * image's alt. The text of a field itself is put into the draft by the
 * editor the owner is in, through that editor's own save.
 */

export type Acceptance =
  | {
      kind: 'applied'
      /** The mark replaced (null: none); absent when no mark is involved. */
      previousMark?: TranslationMark | null
    }
  | { kind: 'reserved-term' }

function isMarkedTranslation(row: Doc<'aiSuggestions'>): boolean {
  return (
    row.target.kind === 'field' &&
    isTranslationMode(row.mode) &&
    row.target.locale !== SOURCE_LOCALE
  )
}

/** Puts the accepted proposal's effects in place. */
export async function applyAcceptance(
  ctx: MutationCtx,
  row: Doc<'aiSuggestions'>,
  now: number,
): Promise<Acceptance> {
  const { target } = row
  if (target.kind === 'media-alt') {
    const outcome = await saveAcceptedAiAlt(
      ctx,
      { mediaId: target.mediaId, locale: target.locale, alt: row.after },
      now,
    )
    return outcome.kind === 'saved'
      ? { kind: 'applied' }
      : { kind: 'reserved-term' }
  }
  if (!isMarkedTranslation(row)) {
    return { kind: 'applied' }
  }
  const document = { collection: target.collection, key: target.key }
  const marks = await readMarks(ctx, document, target.locale)
  const previousMark = marks.find(({ field }) => field === target.field) ?? null
  // A machine translation is "da rivedere" until the owner reads it.
  await writeMarks(
    ctx,
    { ...document, locale: target.locale },
    [
      {
        field: target.field,
        sourceHash: toTextHash(row.source),
        textHash: toTextHash(row.after),
        state: 'to-review',
      },
    ],
    now,
  )
  return { kind: 'applied', previousMark }
}

/** Takes the effects of an accepted proposal back: the alt, the mark. */
export async function revertAcceptance(
  ctx: MutationCtx,
  row: Doc<'aiSuggestions'>,
  now: number,
): Promise<void> {
  const { target } = row
  if (target.kind === 'media-alt') {
    await restoreAltBeforeAi(
      ctx,
      { mediaId: target.mediaId, locale: target.locale, alt: row.before },
      now,
    )
    return
  }
  if (isMarkedTranslation(row) && row.previousMark !== undefined) {
    await restoreMark(
      ctx,
      {
        document: { collection: target.collection, key: target.key },
        locale: target.locale,
        field: target.field,
      },
      row.previousMark,
      now,
    )
  }
}
