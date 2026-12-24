import { Text } from '@astryxdesign/core/Text'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import {
  ConfirmDialog,
  type DialogProblem,
} from '../../shared/ui/confirm-dialog'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/** Asks before a project goes to the Cestino; a refusal stays in the dialog. */
export function RemoveProjectDialog({
  projectKey,
  title,
  isLive,
  onClose,
  onRemoved,
}: {
  projectKey: string
  title: string
  /** Published: it stays online until the next publish. */
  isLive: boolean
  onClose: () => void
  onRemoved: () => void
}) {
  const deleteProject = useMutation(api.projects.deleteProject)
  const [problem, setProblem] = useState<DialogProblem | null>(null)

  const remove = async () => {
    setProblem(null)
    try {
      const outcome = await deleteProject({ key: projectKey })
      if (outcome.kind === 'linked') {
        setProblem({ lead: LIST_COPY.removeLinked })
      } else {
        onRemoved()
      }
    } catch {
      setProblem({ lead: LIST_COPY.removeFailed })
    }
  }

  return (
    <ConfirmDialog
      title={LIST_COPY.removeConfirmTitle(title)}
      description={LIST_COPY.removeConfirmDescription(isLive)}
      confirmLabel={LIST_COPY.removeConfirm}
      cancelLabel={LIST_COPY.removeCancel}
      isDestructive
      error={problem}
      onConfirm={remove}
      onClose={onClose}
    >
      {isLive && (
        <Text type="body" color="secondary" as="p" className="leading-normal">
          {LIST_COPY.removeLive}
        </Text>
      )}
    </ConfirmDialog>
  )
}
