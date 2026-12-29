import { v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { readDraftRevision, readDraftSnapshot } from '../content/drafts'
import { type DocumentRef, toDocumentPath } from '../content/snapshot'
import { toTranslationFields } from '../translations/fields'
import { markTranslationsReviewed } from '../translations/review'
import { SEED_HOME_DOCUMENTS, SEED_PAGE_DOCUMENTS } from './documents'
import { readSeedReviewRows, SEED_TRANSLATED_LOCALES } from './reviewtable'

/**
 * The owner's yes to the review table (ADR 0006), run only after it: marks
 * reviewed every seed translation whose text, and whose Italian, are still
 * the ones in the table he read. Anything else stays to review and is
 * listed. A text changed after the marking goes back to review on its own:
 * a mark holds the hashes of both texts (`translations/status.ts`).
 */

export const seedReviewOutcomeValidator = v.object({
  marked: v.number(),
  /** `document field locale` of every translation left to review. */
  left: v.array(v.string()),
})

function toTexts(
  snapshot: NonNullable<Awaited<ReturnType<typeof readDraftSnapshot>>>,
  locale: 'it' | (typeof SEED_TRANSLATED_LOCALES)[number],
) {
  return new Map(
    toTranslationFields(snapshot, locale).map(({ field, text }) => [
      field,
      text,
    ]),
  )
}

async function markDocument(
  ctx: MutationCtx,
  document: DocumentRef,
  now: number,
) {
  const [snapshot, revision] = await Promise.all([
    readDraftSnapshot(ctx, document),
    readDraftRevision(ctx, document),
  ])
  if (snapshot === null || revision === null) {
    return { marked: 0, left: [] }
  }
  const path = toDocumentPath(document)
  const rows = readSeedReviewRows(path)
  const italian = toTexts(snapshot, 'it')
  let marked = 0
  const left: string[] = []
  for (const locale of SEED_TRANSLATED_LOCALES) {
    const texts = toTexts(snapshot, locale)
    const isAsRead = (row: (typeof rows)[number]) =>
      italian.get(row.field) === row.it && texts.get(row.field) === row[locale]
    left.push(
      ...rows
        .filter((row) => !isAsRead(row))
        .map(({ field }) => `${path} ${field} ${locale}`),
    )
    const fields = rows.filter(isAsRead).map(({ field }) => field)
    const outcome = await markTranslationsReviewed(
      ctx,
      { document, locale, fields, revision },
      now,
    )
    marked += outcome.kind === 'marked' ? outcome.marked : 0
  }
  return { marked, left }
}

export async function markSeedTranslationsReviewed(
  ctx: MutationCtx,
  now: number,
) {
  const documents = [...SEED_HOME_DOCUMENTS, ...SEED_PAGE_DOCUMENTS]
  const outcomes = await Promise.all(
    documents.map((document) => markDocument(ctx, document, now)),
  )
  return {
    marked: outcomes.reduce((sum, { marked }) => sum + marked, 0),
    left: outcomes.flatMap(({ left }) => left),
  }
}
