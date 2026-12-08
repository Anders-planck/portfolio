import type { QueryCtx } from '../../_generated/server'
import { readDraftRevision, readDraftSnapshot } from '../content/drafts'
import type { DocumentRef, Snapshot } from '../content/snapshot'

/** A draft read at the revision the owner saw, or why it cannot be written. */
export type DraftAtRevision =
  | { kind: 'ready'; snapshot: Snapshot }
  | { kind: 'stale' }
  | { kind: 'refused'; reason: 'no-document' }

/**
 * The draft of `document` if it is still at `revision`: what a write that
 * rests on what the owner read (a save, a review) checks before it writes.
 */
export async function readDraftAtRevision(
  ctx: QueryCtx,
  document: DocumentRef,
  revision: number,
): Promise<DraftAtRevision> {
  const [snapshot, current] = await Promise.all([
    readDraftSnapshot(ctx, document),
    readDraftRevision(ctx, document),
  ])
  if (snapshot === null || current === null) {
    return { kind: 'refused', reason: 'no-document' }
  }
  return current === revision ? { kind: 'ready', snapshot } : { kind: 'stale' }
}
