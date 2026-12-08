import type { FunctionArgs, FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'

/** What the AI assistant answers, as the backend states it (ticket 14). */
export type AiTarget = FunctionArgs<typeof api.ai.start>['target']
export type AiMode = FunctionArgs<typeof api.ai.start>['mode']
export type AiStartOutcome = FunctionReturnType<typeof api.ai.start>
export type AiDecisionOutcome = FunctionReturnType<typeof api.ai.accept>
export type AiStatus = FunctionReturnType<typeof api.ai.getStatus>
export type AiSuggestion = FunctionReturnType<
  typeof api.ai.listSuggestions
>[number]

/** The commands of the owner on the assistant, all answered by the backend. */
export interface AiCommands {
  start: (mode: AiMode) => Promise<AiStartOutcome>
  retry: (suggestionId: AiSuggestion['id']) => Promise<AiStartOutcome>
  cancel: (suggestionId: AiSuggestion['id']) => Promise<AiDecisionOutcome>
  accept: (suggestionId: AiSuggestion['id']) => Promise<AiDecisionOutcome>
  reject: (
    suggestionId: AiSuggestion['id'],
    reason: string,
  ) => Promise<AiDecisionOutcome>
  undo: (suggestionId: AiSuggestion['id']) => Promise<AiDecisionOutcome>
}
