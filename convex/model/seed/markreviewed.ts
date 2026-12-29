import { v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { readDraftRevision, readDraftSnapshot } from '../content/drafts'
import { type DocumentRef, toDocumentPath } from '../content/snapshot'
import { publishSeedNoteOnce } from '../notes/seed'
import { markTranslationsReviewed } from '../translations/review'
import { isApprovedTranslation } from './approved'
import { SEED_NOTE_DOCUMENT } from './documents'
import { toTexts } from './fill'
import { SEED_TRANSLATED_LOCALES } from './reviewtable'

/**
 * Marks reviewed every translation of the seed's documents the owner
 * approved (`approved.ts`, ADR 0006), its Italian included. The seed marks
 * what it publishes; `seed:markSeedTranslationsReviewed` marks a deployment
 * the seed updated. Anything else stays to review and is listed. A text
 * changed after the marking goes back to review on its own: a mark holds
 * the hashes of both texts (`translations/status.ts`).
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
  const italian = toTexts(snapshot, 'it')
  let marked = 0
  const left: string[] = []
  for (const locale of SEED_TRANSLATED_LOCALES) {
    const texts = toTexts(snapshot, locale)
    const translated = [...italian].flatMap(([field, it]) => {
      const text = texts.get(field) ?? ''
      return it === '' || text === '' ? [] : [{ field, it, text }]
    })
    const isApproved = ({ field, it, text }: (typeof translated)[number]) =>
      isApprovedTranslation({ document: path, field, locale, it, text })
    left.push(
      ...translated
        .filter((translation) => !isApproved(translation))
        .map(({ field }) => `${path} ${field} ${locale}`),
    )
    const fields = translated.filter(isApproved).map(({ field }) => field)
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
