import type { AiCommands, AiSuggestion } from './ai-assist-types'
import { runOrNotify, toDecisionNotice, toStartNotice } from './ai-notices'

export interface AiSuggestionViewProps {
  suggestion: AiSuggestion
  /** The text now in the field the suggestion is for. */
  currentText: string
  commands: AiCommands
  /** Puts a text into the field being edited (the editor saves it). */
  onApply: (text: string) => void
  onNotice: (notice: string) => void
  /** A decision was taken or refused: where it was made may be gone, so focus moves on. */
  onDecided: () => void
}

/** What the owner can do with a suggestion; each one says how it went. */
export interface SuggestionHandlers {
  onCancel: () => Promise<void>
  onAccept: () => Promise<void>
  onReject: (reason: string) => Promise<void>
  onRegenerate: () => Promise<void>
  onUndo: () => Promise<void>
  onRetry: () => Promise<void>
  /** Puts the accepted text in the field, for a tab that was closed before it was. */
  onApplyAccepted: () => void
}

export function useSuggestionHandlers({
  suggestion,
  commands,
  onApply,
  onNotice,
  onDecided,
}: AiSuggestionViewProps): SuggestionHandlers {
  const { id } = suggestion
  return {
    onCancel: () =>
      runOrNotify(onNotice, async () => {
        await commands.cancel(id)
      }),
    onAccept: () =>
      runOrNotify(onNotice, async () => {
        const outcome = await commands.accept(id)
        onNotice(toDecisionNotice(outcome))
        if (outcome.kind === 'done') {
          onApply(suggestion.after)
        }
        onDecided()
      }),
    onReject: (reason) =>
      runOrNotify(onNotice, async () => {
        onNotice(toDecisionNotice(await commands.reject(id, reason)))
        onDecided()
      }),
    onRegenerate: () =>
      runOrNotify(onNotice, async () => {
        onNotice(toStartNotice(await commands.start(suggestion.mode)))
      }),
    onUndo: () =>
      runOrNotify(onNotice, async () => {
        const outcome = await commands.undo(id)
        onNotice(toDecisionNotice(outcome))
        if (outcome.kind === 'done') {
          onApply(suggestion.before)
        }
        onDecided()
      }),
    onRetry: () =>
      runOrNotify(onNotice, async () => {
        onNotice(toStartNotice(await commands.retry(id)))
      }),
    onApplyAccepted: () => {
      onApply(suggestion.after)
    },
  }
}
