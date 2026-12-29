import { useGuardedDraft } from './leave-guard'

const nothingToSave = () => Promise.resolve(true)

/** A text kept out of the saves for a choice, as the note screen holds one. */
export function HeldBackText() {
  useGuardedDraft(nothingToSave, () => ({ isWaiting: false, isHeldBack: true }))
  return null
}
