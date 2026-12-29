import { v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { readDraftRevision, readDraftSnapshot } from '../content/drafts'
import { type DocumentRef, toDocumentPath } from '../content/snapshot'
import { publishSeedNoteOnce } from '../notes/seed'
import { markTranslationsReviewed } from '../translations/review'
import { SEED_NOTE_DOCUMENT } from './documents'
import { toTexts } from './fill'
import { readSeedReviewRows, SEED_TRANSLATED_LOCALES } from './reviewtable'

/**
 * The owner approved the review table (`review.json`, ADR 0006): marks
 * reviewed every seed translation whose text, and whose Italian, are still
 * the table's. The seed marks what it publishes; `seed:markSeedTranslationsReviewed`
 * marks a deployment the seed updated. Anything else stays to review and is
 * listed. A text changed after the marking goes back to review on its own:
 * a mark holds the hashes of both texts (`translations/status.ts`).
 */

export const seedReviewOutcomeValidator = v.object({
  marked: v.number(),
  /** `document field locale` of every translation left to review. */
  left: v.array(v.string()),
})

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
    if (outcome.kind !== 'marked') {
      const reason = outcome.kind === 'refused' ? outcome.reason : outcome.kind
      throw new Error(`${path} ${locale} was not marked reviewed (${reason})`)
    }
    marked += outcome.marked
  }
  return { marked, left }
}

export async function markSeedTranslationsReviewed(
  ctx: MutationCtx,
  documents: readonly DocumentRef[],
  now: number,
) {
  const outcomes = await Promise.all(
    documents.map((document) => markDocument(ctx, document, now)),
  )
  return {
    marked: outcomes.reduce((sum, { marked }) => sum + marked, 0),
    left: outcomes.flatMap(({ left }) => left),
  }
}

/** Publishes the seed note, its approved translations reviewed. */
export async function publishSeedNoteReviewed(ctx: MutationCtx, now: number) {
  await publishSeedNoteOnce(ctx, now)
  await markSeedTranslationsReviewed(ctx, [SEED_NOTE_DOCUMENT], now)
}
