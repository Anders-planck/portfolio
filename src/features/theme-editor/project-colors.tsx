import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import {
  type ProjectChoice,
  projectChoicesQueryOptions,
} from '../../entities/project/project-choices-query-options'
import type { ProjectColorToken } from '../../entities/project/project-color'

/**
 * Every project with the colour it wears. The token is part of the project's
 * own draft, so a change saves there and goes live with the project from
 * Pubblica.
 */
export function useProjectColors() {
  const projects = useQuery(projectChoicesQueryOptions())
  const saveDraft = useMutation(api.content.saveDraft)
  const [failedKey, setFailedKey] = useState<string | null>(null)
  const changeColor = async (
    project: ProjectChoice,
    colorToken: ProjectColorToken,
  ) => {
    setFailedKey(null)
    try {
      await saveDraft({
        edit: {
          collection: 'project',
          key: project.key,
          fields: { colorToken },
        },
      })
    } catch {
      setFailedKey(project.key)
    }
  }
  return { projects, failedKey, changeColor }
}
