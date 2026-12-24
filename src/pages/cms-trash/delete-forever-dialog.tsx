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
  const [problem, setProblem] = useState<DialogProblem | null>(null)
  const [isInUse, setIsInUse] = useState(false)
  return (
    <ConfirmDialog
      title={COPY.deleteForeverTitle(title)}
      description={COPY.deleteForeverDescription}
      confirmLabel={COPY.deleteForever}
      cancelLabel={COPY.deleteForeverCancel}
      isDestructive
      isConfirmDisabled={isInUse}
      error={problem}
      onConfirm={async () => {
        setProblem(null)
        try {
          const outcome = await onDelete()
          switch (outcome.kind) {
            // A media something uses again stays.
            case 'in-use':
              setProblem(COPY.deleteForeverInUse(outcome.places))
              setIsInUse(true)
              return
            // «Torna qui» to that release would want it back.
            case 'in-history':
              setProblem(COPY.deleteForeverInHistory)
              return
            // Already gone is what was asked for.
            case 'deleted':
            case 'not-found':
              onDeleted()
          }
        } catch {
          setProblem(COPY.deleteForeverFailed)
        }
      }}
      onClose={onClose}
    />
  )
}
