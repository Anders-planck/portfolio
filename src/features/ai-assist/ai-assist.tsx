import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { AiAssistPanel } from './ai-assist-panel'
import type { AiCommands, AiMode, AiTarget } from './ai-assist-types'

const STATUS_QUERY_OPTIONS = convexQueryOptions(api.ai.getStatus, {})

export interface AiAssistProps {
  target: AiTarget
  modes: readonly AiMode[]
  /** The text now in the field the assistant works on. */
  currentText: string
  /** Puts a text into the field being edited; that editor saves it. */
  onApply: (text: string) => void
  hint?: string
  footnote?: string
  /** Which text the assistant is on, where the screen does not say it. */
  subject?: string
  modeLabels?: Partial<Record<AiMode, string>>
  /** Nothing is drawn until something has been asked. */
  isQuiet?: boolean
}

/**
 * The commands as the owner's backend answers them. A refusal (signed out,
 * no longer the owner) goes to the route's error boundary (DATA-03); any
 * other failure is thrown for the panel to word.
 */
function useAiCommands(target: AiTarget): AiCommands {
  const start = useMutation(api.ai.start)
  const retry = useMutation(api.ai.retry)
  const cancel = useMutation(api.ai.cancel)
  const accept = useMutation(api.ai.accept)
  const reject = useMutation(api.ai.reject)
  const undo = useMutation(api.ai.undo)
  const takeRefusal = useBackendRefusal()
  const guarded = async <Outcome,>(call: () => Promise<Outcome>) => {
    try {
      return await call()
    } catch (error: unknown) {
      takeRefusal(error)
      throw error
    }
  }
  return {
    start: (mode) => guarded(() => start({ target, mode })),
    retry: (suggestionId) => guarded(() => retry({ suggestionId })),
    cancel: (suggestionId) => guarded(() => cancel({ suggestionId })),
    accept: (suggestionId) => guarded(() => accept({ suggestionId })),
    reject: (suggestionId, reason) =>
      guarded(() => reject({ suggestionId, reason })),
    undo: (suggestionId) => guarded(() => undo({ suggestionId })),
  }
}

/**
 * The assistant for one field or image: the CMS's live view of the target's
 * suggestions and the commands on them, shown by `AiAssistPanel`.
 */
export function AiAssist({
  target,
  modes,
  currentText,
  onApply,
  isQuiet = false,
  ...panel
}: AiAssistProps) {
  const status = useQuery(STATUS_QUERY_OPTIONS)
  const suggestions = useQuery(
    convexQueryOptions(api.ai.listSuggestions, { target }),
  )
  const commands = useAiCommands(target)
  if (isQuiet && suggestions.data?.[0] === undefined) {
    return null
  }
  return (
    <AiAssistPanel
      {...panel}
      modes={modes}
      // The panel waits for both reads: its mode buttons need to know what is open.
      status={suggestions.isPending ? undefined : status.data}
      hasLoadFailed={status.isError || suggestions.isError}
      suggestion={suggestions.data?.[0]}
      currentText={currentText}
      commands={commands}
      onApply={onApply}
    />
  )
}
