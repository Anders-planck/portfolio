import { Text } from '@astryxdesign/core/Text'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import {
  ConfirmDialog,
  type DialogProblem,
} from '../../shared/ui/confirm-dialog'

const COPY = CMS_NOTE_MESSAGES.panel

/** Asks before a note goes to the Cestino; a failure stays in the dialog. */
export function RemoveNoteDialog({
  noteKey,
  title,
  isLive,
  onClose,
  onRemoved,
}: {
  noteKey: string
  title: string
  /** Published: it stays online until the next publish. */
  isLive: boolean
  onClose: () => void
  onRemoved: () => void
}) {
  const deleteNote = useMutation(api.notes.deleteNote)
  const [problem, setProblem] = useState<DialogProblem | null>(null)

  const remove = async () => {
    setProblem(null)
    try {
      await deleteNote({ key: noteKey })
      onRemoved()
    } catch {
      setProblem(COPY.removeFailed)
    }
  }

  return (
    <ConfirmDialog
      title={COPY.removeTitle(title)}
      description={COPY.removeDescription}
      confirmLabel={COPY.removeConfirm}
      cancelLabel={COPY.removeCancel}
      isDestructive
      error={problem}
      onConfirm={remove}
      onClose={onClose}
    >
      {isLive && (
        <Text type="body" color="secondary" as="p" className="leading-normal">
          {COPY.removeLive}
        </Text>
      )}
    </ConfirmDialog>
  )
}
