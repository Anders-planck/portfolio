import { AI_ASSIST_MESSAGES } from './ai-assist-messages'
import type { AiDecisionOutcome, AiStartOutcome } from './ai-assist-types'

const COPY = AI_ASSIST_MESSAGES

/** What a refused request says; nothing when it started. */
export function toStartNotice(outcome: AiStartOutcome) {
  return outcome.kind === 'refused' ? COPY.start[outcome.reason] : ''
}

/** What a refused decision says; nothing when it was taken. */
export function toDecisionNotice(outcome: AiDecisionOutcome) {
  return outcome.kind === 'refused' ? COPY.decision[outcome.reason] : ''
}

/** Runs a command; a failure of the call itself becomes a notice (DATA-03). */
export async function runOrNotify(
  onNotice: (notice: string) => void,
  task: () => Promise<void>,
) {
  try {
    await task()
  } catch {
    onNotice(COPY.failedToRun)
  }
}
