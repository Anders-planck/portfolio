import { ConvexError, type Infer, v } from 'convex/values'

import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { type Locale, LOCALES } from '../content/locales'
import { readReservedTermMatcher } from '../reserved/terms'
import { toMediaKindFromMime } from './files'
import type { AltReviewState } from './tables'

/**
 * Alt text per locale (story 41). The owner's own words are `reviewed`;
 * the ones the AI assistant wrote are `to-review` until the owner marks them.
 */

/** Screen readers read alt in one breath; longer belongs in a caption. */
export const MAX_ALT_LENGTH = 300

/**
 * A blank alt is refused, not stored: an image shown with an empty alt says
 * nothing to a screen reader. A decorative image would be an explicit flag
 * of its own (not built yet). Alt holding a reserved term is refused too:
 * alt is live data, so on an image a live page shows it would be public at
 * once, before any publish could check it (ADR 0009).
 */
export const altSaveOutcomeValidator = v.union(
  v.object({ kind: v.literal('saved'), savedAt: v.number() }),
  v.object({
    kind: v.literal('refused'),
    reason: v.union(v.literal('empty'), v.literal('reserved-term')),
  }),
)
export type AltSaveOutcome = Infer<typeof altSaveOutcomeValidator>

/** Written alt text by locale (blank ones left out): the one test of "has alt". */
export function toAltByLocale(
  alts: readonly Pick<Doc<'mediaAlt'>, 'locale' | 'alt'>[],
): Map<Locale, string> {
  return new Map(
    alts
      .filter((record) => record.alt.trim() !== '')
      .map((record) => [record.locale, record.alt]),
  )
}

export function readAltRecords(
  ctx: QueryCtx,
  mediaId: Id<'media'>,
): Promise<Doc<'mediaAlt'>[]> {
  return ctx.db
    .query('mediaAlt')
    .withIndex('by_media_and_locale', (query) => query.eq('mediaId', mediaId))
    .take(LOCALES.length)
}

/**
 * Saves the owner's alt for one locale; saving the same text again is
 * harmless (DATA-06). Only images take alt text; a blank one, or one with
 * a reserved term, is refused.
 */
export function saveOwnerAlt(
  ctx: MutationCtx,
  edit: { mediaId: Id<'media'>; locale: Locale; alt: string },
  now: number,
): Promise<AltSaveOutcome> {
  return writeAlt(ctx, edit, 'reviewed', now)
}

/**
 * Saves an alt the AI assistant wrote and the owner accepted: `to-review`,
 * so the unreviewed-AI rule blocks a publish until the owner marks it read
 * (ticket 14). The same limits apply as to the owner's own.
 */
export function saveAcceptedAiAlt(
  ctx: MutationCtx,
  edit: { mediaId: Id<'media'>; locale: Locale; alt: string },
  now: number,
): Promise<AltSaveOutcome> {
  return writeAlt(ctx, edit, 'to-review', now)
}

/** Puts back what an undone AI alt replaced; nothing before means no alt. */
export async function restoreAltBeforeAi(
  ctx: MutationCtx,
  edit: { mediaId: Id<'media'>; locale: Locale; alt: string },
  now: number,
): Promise<void> {
  if (edit.alt.trim() === '') {
    const record = await findAltRecord(ctx, edit.mediaId, edit.locale)
    if (record !== null) {
      await ctx.db.delete(record._id)
    }
    return
  }
  // What was there is put back as unreviewed: whoever wrote it, nobody
  // vouched for it since, and the owner can mark it read again.
  await writeAlt(ctx, edit, 'to-review', now)
}

function findAltRecord(ctx: QueryCtx, mediaId: Id<'media'>, locale: Locale) {
  return ctx.db
    .query('mediaAlt')
    .withIndex('by_media_and_locale', (query) =>
      query.eq('mediaId', mediaId).eq('locale', locale),
    )
    .unique()
}

async function writeAlt(
  ctx: MutationCtx,
  edit: { mediaId: Id<'media'>; locale: Locale; alt: string },
  reviewState: AltReviewState,
  now: number,
): Promise<AltSaveOutcome> {
  const media = await ctx.db.get(edit.mediaId)
  if (media === null || toMediaKindFromMime(media.mime) !== 'image') {
    throw new ConvexError({
      code: 'INVALID_ALT_EDIT',
      message: 'Alt text belongs to an existing image',
    })
  }
  const alt = edit.alt.trim()
  if (alt === '') {
    return { kind: 'refused', reason: 'empty' }
  }
  if (alt.length > MAX_ALT_LENGTH) {
    throw new ConvexError({
      code: 'INVALID_ALT_EDIT',
      message: `Alt text holds at most ${String(MAX_ALT_LENGTH)} characters`,
    })
  }
  if ((await readReservedTermMatcher(ctx)).hasTermIn(alt)) {
    return { kind: 'refused', reason: 'reserved-term' }
  }
  const record = await findAltRecord(ctx, edit.mediaId, edit.locale)
  const fields = { alt, reviewState, updatedAt: now }
  if (record === null) {
    await ctx.db.insert('mediaAlt', {
      mediaId: edit.mediaId,
      locale: edit.locale,
      ...fields,
    })
  } else {
    await ctx.db.patch(record._id, fields)
  }
  return { kind: 'saved', savedAt: now }
}
