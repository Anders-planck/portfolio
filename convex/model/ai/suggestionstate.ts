import { type Infer, v } from 'convex/values'

/**
 * The states of an AI suggestion (GLOSSARY "AI suggestion", ADR 0006) and the
 * only moves between them (pure). A suggestion is a proposal: nothing here
 * applies it, the owner's accept does.
 */

export const suggestionStatusValidator = v.union(
  v.literal('running'),
  v.literal('ready'),
  v.literal('accepted'),
  v.literal('rejected'),
  v.literal('failed'),
  v.literal('cancelled'),
)
export type SuggestionStatus = Infer<typeof suggestionStatusValidator>

export const SUGGESTION_STATUSES: readonly SuggestionStatus[] =
  suggestionStatusValidator.members.map((member) => member.value)

/** What can happen to a suggestion: the run ends, or the owner decides. */
export type SuggestionEvent =
  'finish' | 'fail' | 'cancel' | 'accept' | 'reject' | 'undo' | 'retry'

export type SuggestionTransition =
  | { kind: 'moved'; status: SuggestionStatus }
  /** The command was already carried out (a double click, a retried request). */
  | { kind: 'unchanged' }
  | { kind: 'refused' }

const MOVES: Readonly<
  Record<SuggestionStatus, Partial<Record<SuggestionEvent, SuggestionStatus>>>
> = {
  running: { finish: 'ready', fail: 'failed', cancel: 'cancelled' },
  ready: { accept: 'accepted', reject: 'rejected' },
  // Undo hands the decision back: the text returns to what it was and the
  // proposal waits for the owner again.
  accepted: { undo: 'ready' },
  rejected: {},
  failed: { retry: 'running' },
  cancelled: { retry: 'running' },
}

/** The command a state is already the result of: repeating it is harmless. */
const REPEATABLE: Readonly<Partial<Record<SuggestionStatus, SuggestionEvent>>> =
  {
    accepted: 'accept',
    rejected: 'reject',
    cancelled: 'cancel',
    running: 'retry',
  }

export function toSuggestionTransition(
  status: SuggestionStatus,
  event: SuggestionEvent,
): SuggestionTransition {
  const next = MOVES[status][event]
  if (next !== undefined) {
    return { kind: 'moved', status: next }
  }
  return REPEATABLE[status] === event
    ? { kind: 'unchanged' }
    : { kind: 'refused' }
}
