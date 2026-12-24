import type { MutationCtx } from '../../_generated/server'
import { readDraftSnapshot } from '../content/drafts'
import { LOCALES } from '../content/locales'
import { unscheduleDocument } from '../content/unschedule'
import { moveDraftToTrash } from '../trash/movetotrash'
import { findNote } from './drafts'

/**
 * Moves a note's draft to the trash with every locale. A scheduled release
 * no longer carries it; a live note stays online until the next publish
 * takes it off (Pubblica lists it as a removal).
 */
export async function deleteNoteDraft(
  ctx: MutationCtx,
  key: string,
  now: number,
): Promise<{ kind: 'deleted' } | { kind: 'not-found' }> {
  const note = await findNote(ctx, key)
  const snapshot = await readDraftSnapshot(ctx, { collection: 'note', key })
  if (note === null || snapshot === null) {
    return { kind: 'not-found' }
  }
  await moveDraftToTrash(ctx, snapshot, now)
  await unscheduleDocument(ctx, { collection: 'note', key })
  const contents = await ctx.db
    .query('noteContent')
    .withIndex('by_note_and_locale', (query) => query.eq('noteId', note._id))
    .take(LOCALES.length)
  for (const content of contents) {
    await ctx.db.delete(content._id)
  }
  await ctx.db.delete(note._id)
  return { kind: 'deleted' }
}
