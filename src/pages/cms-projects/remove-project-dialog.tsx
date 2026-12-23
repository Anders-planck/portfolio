import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/** Asks before a project goes to the Cestino; a refusal stays in the dialog. */
export function RemoveProjectDialog({
  projectKey,
  title,
  onClose,
  onRemoved,
}: {
  projectKey: string
  title: string
  onClose: () => void
  onRemoved: () => void
}) {
  const deleteProject = useMutation(api.projects.deleteProject)
  const [problem, setProblem] = useState<string | null>(null)

  const remove = async () => {
    setProblem(null)
    try {
      const outcome = await deleteProject({ key: projectKey })
      if (outcome.kind === 'live') {
        setProblem(LIST_COPY.removeLive)
      } else if (outcome.kind === 'linked') {
        setProblem(LIST_COPY.removeLinked)
      } else {
        onRemoved()
      }
    } catch {
      setProblem(LIST_COPY.removeFailed)
    }
  }

  return (
    <ConfirmDialog
      title={LIST_COPY.removeConfirmTitle(title)}
      description={LIST_COPY.removeConfirmDescription}
      confirmLabel={LIST_COPY.removeConfirm}
      cancelLabel={LIST_COPY.removeCancel}
      isDestructive
      error={problem}
      onConfirm={remove}
      onClose={onClose}
    />
  )
}
