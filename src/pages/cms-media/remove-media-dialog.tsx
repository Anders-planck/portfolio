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
  // What stopped the delete, if anything: the words and the button follow.
  const [refusal, setRefusal] = useState<
    { kind: 'in-use'; places: number } | { kind: 'failed' } | null
  >(null)

  const remove = async () => {
    setRefusal(null)
    try {
      const outcome = await deleteMedia({ mediaId })
      // Used since the panel opened: it stays, and the dialog says where.
      if (outcome.kind === 'in-use') {
        setRefusal(outcome)
        return
      }
      onRemoved()
    } catch {
      setRefusal({ kind: 'failed' })
    }
  }

  return (
    <ConfirmDialog
      title={COPY.removeTitle(fileName)}
      description={COPY.removeDescription}
      confirmLabel={COPY.removeConfirm}
      cancelLabel={COPY.removeCancel}
      isDestructive
      isConfirmDisabled={refusal?.kind === 'in-use'}
      error={
        refusal === null
          ? null
          : refusal.kind === 'in-use'
            ? COPY.removeInUse(refusal.places)
            : COPY.removeFailed
      }
      onConfirm={remove}
      onClose={onClose}
    />
  )
}
