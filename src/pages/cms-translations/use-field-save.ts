import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'

import { useGuardedDraft } from '../../entities/draft/leave-guard'
import { AUTOSAVE_DELAY_MS } from '../../entities/draft/use-draft-autosave'
import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { type FieldSaveState, toSaveState } from './field-save-state'
import type { TranslationSaveOutcome } from './translations-types'
import { useSaveOnLeave } from './use-field-draft'

/** Ended without the text being saved: leaving asks about it. */
const NOT_SAVED: readonly FieldSaveState['kind'][] = [
  'failed',
  'stale',
  'refused',
  'too-long',
]

/**
 * Leaving the screen saves the text not sent yet, or waits for the one on
 * its way. It asks first, saving nothing, for a text held by a change made
 * elsewhere; and for one refused or failed by its last save.
 */
function useFieldLeaveGuard({
  unsent,
  isHeldNow,
  lastSave,
  sending,
  latestSave,
}: {
  unsent: RefObject<string | null>
  isHeldNow: RefObject<boolean>
  lastSave: RefObject<FieldSaveState['kind']>
  sending: RefObject<Promise<boolean> | null>
  latestSave: RefObject<(text: string) => Promise<boolean>>
}) {
  const saveNow = useCallback(async () => {
    const text = unsent.current
    if (isHeldNow.current) {
      return false
    }
    if (text !== null) {
      return latestSave.current(text)
    }
    return (await sending.current) ?? true
  }, [unsent, isHeldNow, sending, latestSave])
  useGuardedDraft(saveNow, () => ({
    isWaiting: unsent.current !== null || sending.current !== null,
    isHeldBack: isHeldNow.current || NOT_SAVED.includes(lastSave.current),
  }))
}

/**
 * How one field's text reaches the draft: a moment after the owner stops
 * typing, when they leave the field, and when the screen is left. A text
 * held by a change made elsewhere (`isHeld`) saves only by the owner's
 * hand, and leaving asks about it, as about one refused, failed or late.
 * One hook for the three: the pause, the field and leaving send the same
 * text through the same save, and each must cancel or wait for the others.
 */
export function useFieldSave({
  savedText,
  isHeld,
  unsent,
  send,
  saveText,
}: {
  savedText: string
  isHeld: boolean
  unsent: RefObject<string | null>
  send: (text: string) => void
  saveText: (text: string) => Promise<TranslationSaveOutcome>
}) {
  const [saveState, setSaveState] = useState<FieldSaveState>({ kind: 'idle' })
  const takeRefusal = useBackendRefusal()
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const sending = useRef<Promise<boolean> | null>(null)
  // Which save is the latest: an earlier answer must not clear a later one.
  const saveCount = useRef(0)
  // Read when leaving, which may come before the next render. Only what the
  // last save of the text answered: a review's answer loses no text.
  const isHeldNow = useRef(isHeld)
  useEffect(() => {
    isHeldNow.current = isHeld
  }, [isHeld])
  const lastSave = useRef<FieldSaveState['kind']>('idle')
  // A text saved since, here or elsewhere, leaves nothing of this one to ask.
  useEffect(() => {
    lastSave.current = 'idle'
  }, [savedText])
  const settle = (state: FieldSaveState) => {
    lastSave.current = state.kind
    setSaveState(state)
  }

  /** Saves the text if it changed; false when it could not be saved. */
  const save = async (text: string) => {
    clearTimeout(timer.current)
    send(text)
    if (text === savedText) {
      // Nothing of it is lost any more, whatever the last save answered.
      lastSave.current = 'idle'
      return true
    }
    saveCount.current += 1
    const thisSave = saveCount.current
    // Only the latest save speaks for the text; an earlier answer is stale.
    const isLatest = () => thisSave === saveCount.current
    const saving = (async () => {
      try {
        const outcome = await saveText(text)
        if (isLatest()) {
          settle(toSaveState(outcome))
        }
        return outcome.kind === 'saved'
      } catch (error: unknown) {
        if (!takeRefusal(error) && isLatest()) {
          settle({ kind: 'failed' })
        }
        return false
      } finally {
        if (isLatest()) {
          sending.current = null
        }
      }
    })()
    sending.current = saving
    return saving
  }
  const latestSave = useRef(save)
  useEffect(() => {
    latestSave.current = save
  })

  useSaveOnLeave(unsent, save)
  useEffect(
    () => () => {
      clearTimeout(timer.current)
    },
    [],
  )

  useFieldLeaveGuard({ unsent, isHeldNow, lastSave, sending, latestSave })

  return {
    saveState,
    /** Shows a review's answer under the field; leaving does not read it. */
    showReviewState: setSaveState,
    save,
    /** Typed: saved after a pause, unless a change elsewhere holds it. */
    schedule: () => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        const text = unsent.current
        if (text !== null && !isHeldNow.current) {
          void latestSave.current(text)
        }
      }, AUTOSAVE_DELAY_MS)
    },
  }
}
