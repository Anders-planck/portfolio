import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

const COPY = CMS_MEDIA_MESSAGES.panel

/** Asks before a media goes to the Cestino; a refusal stays in the dialog. */
export function RemoveMediaDialog({
  mediaId,
  fileName,
  onClose,
  onRemoved,
}: {
  mediaId: Id<'media'>
  fileName: string
  onClose: () => void
  onRemoved: () => void
}) {
  const deleteMedia = useMutation(api.media.deleteMedia)
  const [problem, setProblem] = useState<string | null>(null)

  const remove = async () => {
    setProblem(null)
    try {
      // Used since the panel opened: it stays, and the dialog says so.
      if ((await deleteMedia({ mediaId })).kind === 'in-use') {
        setProblem(COPY.removeFailed)
        return
      }
      onRemoved()
    } catch {
      setProblem(COPY.removeFailed)
    }
  }

  return (
    <ConfirmDialog
      title={COPY.removeTitle(fileName)}
      description={COPY.removeDescription}
      confirmLabel={COPY.removeConfirm}
      cancelLabel={COPY.removeCancel}
      isDestructive
      error={problem}
      onConfirm={remove}
      onClose={onClose}
    />
  )
}
