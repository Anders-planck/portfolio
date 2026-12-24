import { Text } from '@astryxdesign/core/Text'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import {
  ConfirmDialog,
  type DialogProblem,
} from '../../shared/ui/confirm-dialog'

const COPY = CMS_PERCORSO_MESSAGES.milestones

/** Asks before a step goes to the Cestino; a failure stays in the dialog. */
export function RemoveMilestoneDialog({
  milestoneKey,
  name,
  isLive,
  onClose,
  onRemoved,
}: {
  milestoneKey: string
  name: string
  /** Published: it stays on Percorso until the next publish. */
  isLive: boolean
  onClose: () => void
  onRemoved: () => void
}) {
  const deleteMilestone = useMutation(api.percorso.deleteMilestone)
  const [problem, setProblem] = useState<DialogProblem | null>(null)

  const remove = async () => {
    setProblem(null)
    try {
      await deleteMilestone({ key: milestoneKey })
      onRemoved()
    } catch {
      setProblem(COPY.removeFailed)
    }
  }

  return (
    <ConfirmDialog
      title={COPY.removeTitle(name)}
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
