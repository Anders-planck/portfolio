import { useHeldBackDraft } from './leave-guard'

/** A text kept out of the saves for a choice, as the note screen holds one. */
export function HeldBackText() {
  useHeldBackDraft(() => true)
  return null
}
