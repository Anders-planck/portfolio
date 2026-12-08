import { type Infer, v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { readDraftRevision, readDraftSnapshot } from '../content/drafts'
import type { Locale } from '../content/locales'
import type { DocumentRef } from '../content/snapshot'
import { readMarks, writeMarks } from './marks'
import { toTranslationRows } from './rows'
import { toTextHash } from './status'

/** Most fields one "mark as reviewed" names. */
export const MAX_REVIEWED_FIELDS = 500

export const translationReviewOutcomeValidator = v.union(
  v.object({ kind: v.literal('marked'), marked: v.number() }),
  /** The draft changed since the owner read it: nothing was marked. */
  v.object({ kind: v.literal('stale') }),
  v.object({
    kind: v.literal('refused'),
    reason: v.union(v.literal('no-document'), v.literal('too-many-fields')),
  }),
)
export type TranslationReviewOutcome = Infer<
  typeof translationReviewOutcomeValidator
>

export interface TranslationReviewRequest {
  document: DocumentRef
  locale: Locale
  fields: readonly string[]
  /** The draft revision the owner read the texts at. */
  revision: number
}

/**
 * The owner read these translations against the Italian as it is now: marks
 * them reviewed, recording the hash of both texts. A field that is blank in
 * either language, or is not a field of the document, is left alone. A
 * draft that moved on since the owner read it (`revision`) marks nothing, so
 * a review never vouches for a text the owner did not see.
 */
export async function markTranslationsReviewed(
  ctx: MutationCtx,
  request: TranslationReviewRequest,
  now: number,
): Promise<TranslationReviewOutcome> {
  const { document, locale, fields, revision } = request
  if (fields.length > MAX_REVIEWED_FIELDS) {
    return { kind: 'refused', reason: 'too-many-fields' }
  }
  const [snapshot, current] = await Promise.all([
    readDraftSnapshot(ctx, document),
    readDraftRevision(ctx, document),
  ])
  if (snapshot === null || current === null) {
    return { kind: 'refused', reason: 'no-document' }
  }
  if (current !== revision) {
    return { kind: 'stale' }
  }
  const asked = new Set(fields)
  const marks = toTranslationRows(
    snapshot,
    locale,
    await readMarks(ctx, document, locale),
  )
    .filter(({ field, text }) => asked.has(field) && text.trim() !== '')
    .map(({ field, source, text }) => ({
      field,
      sourceHash: toTextHash(source),
      textHash: toTextHash(text),
      state: 'reviewed' as const,
    }))
  if (marks.length > 0) {
    await writeMarks(ctx, { ...document, locale }, marks, now)
  }
  return { kind: 'marked', marked: marks.length }
}
