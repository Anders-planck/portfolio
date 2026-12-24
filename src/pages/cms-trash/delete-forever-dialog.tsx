import { useState } from 'react'

import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

const COPY = CMS_PUBLISHING_MESSAGES.trash

/** Asks before an entry leaves the Cestino for good; a failure stays here. */
export function DeleteForeverDialog({
  title,
  onDelete,
  onClose,
  onDeleted,
}: {
  title: string
  /** `in-use`: a media something uses again; it stays. */
  onDelete: () => Promise<{ kind: string }>
  onClose: () => void
  onDeleted: () => void
}) {
  const [problem, setProblem] = useState<string | null>(null)
  return (
    <ConfirmDialog
      title={COPY.deleteForeverTitle(title)}
      description={COPY.deleteForeverDescription}
      confirmLabel={COPY.deleteForever}
      cancelLabel={COPY.deleteForeverCancel}
      isDestructive
      error={problem}
      onConfirm={async () => {
        setProblem(null)
        try {
          if ((await onDelete()).kind === 'in-use') {
            setProblem(COPY.deleteForeverInUse)
            return
          }
          onDeleted()
        } catch {
          setProblem(COPY.deleteForeverFailed)
        }
      }}
      onClose={onClose}
    />
  )
}
