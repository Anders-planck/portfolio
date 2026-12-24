import { type Infer, v } from 'convex/values'

import type { Id } from '../../_generated/dataModel'
import { type DocumentFinding, hasBlockingFinding } from './rules'
import { type DocumentRef, documentRefValidator } from './snapshot'

/** Why a scheduled release did not go live when it came due. */
export const releaseFailureValidator = v.union(
  v.object({ kind: v.literal('rules') }),
  /** These documents, or these media's files, changed after it was scheduled. */
  v.object({
    kind: v.literal('conflict'),
    documents: v.array(documentRefValidator),
    mediaIds: v.optional(v.array(v.id('media'))),
  }),
  /** These media went to the Cestino, and nothing newer went live. */
  v.object({
    kind: v.literal('trash'),
    mediaIds: v.array(v.id('media')),
  }),
)

export type ReleaseFailure = Infer<typeof releaseFailureValidator>

/** A media a scheduled release swaps whose `from` file is gone. */
export interface StaleMedia {
  mediaId: Id<'media'>
  isTrashed: boolean
}

/** Newer content wins over the Cestino, then the rules (decisioni 2e3). */
export function toReleaseFailure({
  conflicts,
  staleMedia,
  findings,
}: {
  conflicts: readonly DocumentRef[]
  staleMedia: readonly StaleMedia[]
  findings: DocumentFinding[]
}): ReleaseFailure | null {
  const mediaIds = staleMedia.map(({ mediaId }) => mediaId)
  if (conflicts.length > 0 || staleMedia.some(({ isTrashed }) => !isTrashed)) {
    const files = mediaIds.length === 0 ? {} : { mediaIds }
    return { kind: 'conflict', documents: [...conflicts], ...files }
  }
  if (mediaIds.length > 0) {
    return { kind: 'trash', mediaIds }
  }
  return hasBlockingFinding(findings) ? { kind: 'rules' } : null
}
