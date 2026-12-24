import { ConvexError } from 'convex/values'

import { type DocumentRef, toDocumentPath } from './snapshot'

/** Limits of one publish request: a release is reviewed by a person. */
export const MAX_SELECTION = 100
export const MAX_NOTE_LENGTH = 500

/**
 * Refuses a publish request that is empty, too large, names a document or a
 * media twice or has a note over the limit. The CMS never sends one, so these are
 * errors, not results.
 */
export function checkPublishLimits({
  selection,
  note,
  mediaIds = [],
}: {
  selection: DocumentRef[]
  note: string
  /** Replaced files chosen too: a release may hold only those. */
  mediaIds?: readonly string[]
}) {
  const count = selection.length + mediaIds.length
  if (count === 0 || count > MAX_SELECTION) {
    throwInvalidPublishRequest(
      `A release holds at least one and at most ${String(MAX_SELECTION)} changes`,
    )
  }
  const selectedKeys = [...selection.map(toDocumentPath), ...mediaIds]
  const repeatedKey = selectedKeys.find(
    (key, index) => selectedKeys.indexOf(key) !== index,
  )
  if (repeatedKey !== undefined) {
    throwInvalidPublishRequest(`${repeatedKey} is selected more than once`)
  }
  if (note.length > MAX_NOTE_LENGTH) {
    throwInvalidPublishRequest(
      `A release note holds at most ${String(MAX_NOTE_LENGTH)} characters`,
    )
  }
}

function throwInvalidPublishRequest(message: string): never {
  throw new ConvexError({ code: 'INVALID_PUBLISH_REQUEST', message })
}
