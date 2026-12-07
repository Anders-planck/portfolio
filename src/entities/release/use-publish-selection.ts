import { useMutation } from 'convex/react'
import type { FunctionArgs } from 'convex/server'
import { useRef, useState } from 'react'

import { api } from '../../../convex/_generated/api'
import type { PublishState } from './publish-outcome-banner'

type Selection = FunctionArgs<typeof api.content.publish>['selection']

/** The request id to send for `selection`: the unconfirmed one if it is the same. */
export function toRequestIdForSelection(
  unconfirmed: { signature: string; requestId: string } | null,
  selection: Selection,
  createRequestId: () => string,
): { signature: string; requestId: string } {
  const signature = JSON.stringify(selection)
  return unconfirmed?.signature === signature
    ? unconfirmed
    : { signature, requestId: createRequestId() }
}

/**
 * Publishes several drafts together, in one release. Like `usePublishDraft`,
 * a publish whose answer was lost is sent again with the same request id,
 * so the backend can never publish twice (DATA-06); a different selection
 * is a new request.
 */
export function usePublishSelection() {
  const publish = useMutation(api.content.publish)
  const unconfirmed = useRef<{ signature: string; requestId: string } | null>(
    null,
  )
  const [publishState, setPublishState] = useState<PublishState>({
    kind: 'idle',
  })

  const publishSelection = async (selection: Selection) => {
    const request = toRequestIdForSelection(
      unconfirmed.current,
      selection,
      () => crypto.randomUUID(),
    )
    unconfirmed.current = request
    try {
      const outcome = await publish({
        selection,
        note: '',
        requestId: request.requestId,
      })
      unconfirmed.current = null
      setPublishState({ kind: 'answered', outcome })
    } catch {
      setPublishState({ kind: 'unconfirmed' })
    }
  }

  return { publishState, publishSelection }
}
