import { useMutation } from 'convex/react'
import type { FunctionArgs } from 'convex/server'
import { useRef, useState } from 'react'

import { api } from '../../../convex/_generated/api'
import type { PublishState } from './publish-outcome-banner'

/** A document of the content store at the draft revision the owner reviewed. */
export type ReviewedDocument = FunctionArgs<
  typeof api.content.publish
>['selection'][number]

/** What names a publish of these documents: the same set at the same revisions. */
function toSignature(documents: readonly ReviewedDocument[]) {
  return documents
    .map(
      ({ collection, key, revision }) =>
        `${collection}/${key}@${String(revision)}`,
    )
    .join('|')
}

/**
 * Publishes several drafts as one release, so they go live together or not
 * at all. Like `usePublishDraft`, an answer that never arrived is retried
 * with the same request id (DATA-06); another set or revisions is new.
 */
export function usePublishDrafts(documents: readonly ReviewedDocument[]) {
  const publish = useMutation(api.content.publish)
  const unconfirmed = useRef<{ signature: string; requestId: string } | null>(
    null,
  )
  const [publishState, setPublishState] = useState<PublishState>({
    kind: 'idle',
  })

  const publishDrafts = async () => {
    const signature = toSignature(documents)
    const requestId =
      unconfirmed.current?.signature === signature
        ? unconfirmed.current.requestId
        : crypto.randomUUID()
    unconfirmed.current = { signature, requestId }
    try {
      const outcome = await publish({
        selection: [...documents],
        note: '',
        requestId,
      })
      unconfirmed.current = null
      setPublishState({ kind: 'answered', outcome })
    } catch {
      setPublishState({ kind: 'unconfirmed' })
    }
  }

  return { publishState, publishDrafts }
}
