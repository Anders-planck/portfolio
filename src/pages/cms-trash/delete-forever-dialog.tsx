import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import {
  ConfirmDialog,
  type DialogProblem,
} from '../../shared/ui/confirm-dialog'

const COPY = CMS_PUBLISHING_MESSAGES.trash

/** What «Elimina per sempre» answers, for a draft or a media. */
export type DeleteForeverOutcome =
  | FunctionReturnType<typeof api.trash.deleteForever>
  | FunctionReturnType<typeof api.media.deleteMediaForever>

function toProblem(
  refusal:
    | Extract<DeleteForeverOutcome, { kind: 'in-use' | 'in-history' }>
    | { kind: 'failed' },
): DialogProblem {
  switch (refusal.kind) {
    case 'in-use':
      return COPY.deleteForeverInUse(refusal.places)
    case 'in-history':
      return COPY.deleteForeverInHistory
    case 'failed':
      return COPY.deleteForeverFailed
  }
}

/** Asks before an entry leaves the Cestino for good; a failure stays here. */
export function DeleteForeverDialog({
  title,
  onDelete,
  onClose,
  onDeleted,
}: {
  title: string
  onDelete: () => Promise<DeleteForeverOutcome>
  onClose: () => void
  onDeleted: () => void
}) {
  // What stopped the delete, if anything: the words and the button follow.
  const [refusal, setRefusal] = useState<
    | Extract<DeleteForeverOutcome, { kind: 'in-use' | 'in-history' }>
    | { kind: 'failed' }
    | null
  >(null)
  return (
    <ConfirmDialog
      title={COPY.deleteForeverTitle(title)}
      description={COPY.deleteForeverDescription}
      confirmLabel={COPY.deleteForever}
      cancelLabel={COPY.deleteForeverCancel}
      isDestructive
      isConfirmDisabled={
        refusal?.kind === 'in-use' || refusal?.kind === 'in-history'
      }
      error={refusal === null ? null : toProblem(refusal)}
      onConfirm={async () => {
        setRefusal(null)
        try {
          const outcome = await onDelete()
          // A media something uses again stays; «Torna qui» to a release
          // would want it back. Already gone is what was asked for.
          if (outcome.kind === 'in-use' || outcome.kind === 'in-history') {
            setRefusal(outcome)
          } else {
            onDeleted()
          }
        } catch {
          setRefusal({ kind: 'failed' })
        }
      }}
      onClose={onClose}
    />
  )
}
