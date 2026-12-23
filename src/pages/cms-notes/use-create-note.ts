import { useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useRef, useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'

/** Why "Nuova nota" opened nothing: the answer was lost, or the limit is hit. */
type CreateProblem = 'failed' | 'limit-reached'

/**
 * Creates an empty note and opens its editor. The key is kept until the
 * create is confirmed, so a retry after a lost answer is the same note.
 */
export function useCreateNote() {
  const createNote = useMutation(api.notes.createNote)
  const navigate = useNavigate()
  const pendingKey = useRef<string | null>(null)
  const [problem, setProblem] = useState<CreateProblem | null>(null)

  const createAndOpen = async () => {
    pendingKey.current ??= crypto.randomUUID()
    try {
      const creation = await createNote({ key: pendingKey.current })
      pendingKey.current = null
      if (creation.kind === 'limit-reached') {
        setProblem('limit-reached')
        return
      }
      await navigate({ to: `${CMS_PATHNAME}/note/${creation.key}` })
    } catch {
      setProblem('failed')
    }
  }
  return { createAndOpen, problem }
}
