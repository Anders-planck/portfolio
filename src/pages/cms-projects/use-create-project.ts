import { useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useRef, useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/**
 * Creates an empty project and opens its editor. The key is kept until the
 * create is confirmed, so a retry after a lost answer is the same project.
 * `problem` says why nothing opened: the answer was lost, or the limit.
 */
export function useCreateProject() {
  const createProject = useMutation(api.projects.createProject)
  const navigate = useNavigate()
  const pendingKey = useRef<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const createAndOpen = async () => {
    // A project's key is its address, so it is a short readable token.
    const key = (pendingKey.current ??= `p-${crypto.randomUUID().slice(0, 8)}`)
    setProblem(null)
    try {
      const creation = await createProject({ key })
      pendingKey.current = null
      if (creation.kind === 'limit-reached') {
        setProblem(LIST_COPY.limitReached)
        return
      }
      await navigate({ to: `${CMS_PATHNAME}/progetti/${key}` })
    } catch {
      setProblem(LIST_COPY.createFailed)
    }
  }

  return { createAndOpen, problem }
}
