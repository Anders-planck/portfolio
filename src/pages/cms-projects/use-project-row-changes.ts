import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import type { ProjectRow } from '../../entities/project/project-draft'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/**
 * The two changes the list makes to a project's draft: its place in the
 * order (the keyboard reorder of resolution 18) and whether it is hidden.
 * `problem` is what to say when the last one did not go through.
 */
export function useProjectRowChanges(
  row: Pick<ProjectRow, 'key' | 'isHidden'>,
) {
  const moveProject = useMutation(api.projects.moveProject)
  const saveDraft = useMutation(api.content.saveDraft)
  // Kept with its row: the panel moves to another one without remounting.
  const [failure, setFailure] = useState<{ key: string; text: string } | null>(
    null,
  )
  const problem = failure?.key === row.key ? failure.text : null
  const setProblem = (text: string | null) => {
    setFailure(text === null ? null : { key: row.key, text })
  }

  const move = async (step: -1 | 1) => {
    setProblem(null)
    try {
      const outcome = await moveProject({
        key: row.key,
        direction: step === -1 ? 'up' : 'down',
      })
      setProblem(outcome.kind === 'not-found' ? LIST_COPY.reorderFailed : null)
    } catch {
      setProblem(LIST_COPY.reorderFailed)
    }
  }
  const changeVisibility = async () => {
    setProblem(null)
    try {
      await saveDraft({
        edit: {
          collection: 'project',
          key: row.key,
          fields: { isHidden: !row.isHidden },
        },
      })
    } catch {
      setProblem(LIST_COPY.hideFailed)
    }
  }

  return { problem, move, changeVisibility }
}
