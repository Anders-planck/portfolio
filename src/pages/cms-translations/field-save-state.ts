import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationReviewOutcome,
  TranslationSaveOutcome,
} from './translations-types'

const { editor: EDITOR_COPY } = TRANSLATIONS_MESSAGES

/** Where the last attempt to save this field ended. */
export type FieldSaveState =
  | { kind: 'idle' }
  | { kind: 'saved' }
  | { kind: 'failed' }
  | { kind: 'stale' }
  | { kind: 'refused' }
  | { kind: 'too-long' }
  | { kind: 'nothing-to-mark' }

export function toSaveState(outcome: TranslationSaveOutcome): FieldSaveState {
  switch (outcome.kind) {
    case 'saved':
      return { kind: 'saved' }
    case 'stale':
      return { kind: 'stale' }
    case 'refused':
      return outcome.reason === 'too-long'
        ? { kind: 'too-long' }
        : { kind: 'refused' }
  }
}

export function toReviewState(
  outcome: TranslationReviewOutcome,
): FieldSaveState {
  switch (outcome.kind) {
    case 'marked':
      return outcome.marked === 0
        ? { kind: 'nothing-to-mark' }
        : { kind: 'idle' }
    case 'stale':
      return { kind: 'stale' }
    case 'refused':
      return { kind: 'refused' }
  }
}

export function toSaveMessage(saveState: FieldSaveState) {
  switch (saveState.kind) {
    case 'idle':
      return ''
    case 'saved':
      return EDITOR_COPY.saved
    case 'failed':
      return EDITOR_COPY.saveFailed
    case 'stale':
      return EDITOR_COPY.stale
    case 'refused':
      return EDITOR_COPY.refused
    case 'too-long':
      return EDITOR_COPY.tooLong
    case 'nothing-to-mark':
      return EDITOR_COPY.nothingToMark
  }
}
