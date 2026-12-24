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
  onDelete: () => Promise<void>
  onClose: () => void
  onDeleted: () => void
}) {
  const [hasFailed, setHasFailed] = useState(false)
  return (
    <ConfirmDialog
      title={COPY.deleteForeverTitle(title)}
      description={COPY.deleteForeverDescription}
      confirmLabel={COPY.deleteForever}
      cancelLabel={COPY.deleteForeverCancel}
      isDestructive
      error={hasFailed ? COPY.deleteForeverFailed : null}
      onConfirm={async () => {
        setHasFailed(false)
        try {
          await onDelete()
          onDeleted()
        } catch {
          setHasFailed(true)
        }
      }}
      onClose={onClose}
    />
  )
}
