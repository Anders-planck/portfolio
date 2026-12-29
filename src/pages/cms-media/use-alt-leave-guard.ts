import { useCallback, useEffect, useRef } from 'react'

import { useGuardedDraft } from '../../entities/draft/leave-guard'
import type { MediaEntry } from '../../entities/media/media-library-query-options'
import {
  type AltDrafts,
  type AltSlot,
  isAltOverLimit,
  toAltSlot,
} from './use-alt-drafts'

/** Typed over the saved alt, and not saved since (the list may lag). */
function isUnsaved(drafts: AltDrafts, slot: AltSlot) {
  const { text, sent, saveState } = drafts.read(slot)
  return (
    text.trim() !== slot.savedAlt && !(text === sent && saveState === 'saved')
  )
}

/** What leaving cannot save: the backend would refuse it, or did. */
function isHeldBack(drafts: AltDrafts, slot: AltSlot, maxAltLength: number) {
  const { text, sent, saveState } = drafts.read(slot)
  return (
    text.trim() === '' ||
    isAltOverLimit(text.trim(), maxAltLength) ||
    (text === sent && saveState.startsWith('refused-'))
  )
}

/** Sent, or sent again after a failure: true once the backend has it. */
async function saveForLeave(drafts: AltDrafts, slot: AltSlot) {
  const { text, sent, saveState } = drafts.read(slot)
  const sending = text === sent ? drafts.sending(slot) : undefined
  const isLost = saveState === 'failed' || sending === undefined
  return (await (isLost ? drafts.save(slot) : sending)) === 'saved'
}

/**
 * Leaving the screen saves every alt typed and not saved, panel open or
 * closed. It asks first when one cannot be saved (empty, over the limit,
 * refused), when a save fails or when the server does not answer in time.
 * An alt goes online once saved, so nothing saves it before the field is
 * left: only leaving does it for a field still open.
 */
export function useAltLeaveGuard(
  drafts: AltDrafts,
  media: readonly MediaEntry[],
  maxAltLength: number,
) {
  const latest = useRef({ drafts, media })
  useEffect(() => {
    latest.current = { drafts, media }
  })
  // The fields whose text is not the saved alt.
  const readUnsavedSlots = useCallback(() => {
    const { drafts: current, media: entries } = latest.current
    return current.keptFields().flatMap(({ mediaId, locale }) => {
      const entry = entries.find((each) => each.mediaId === mediaId)
      const slot = entry === undefined ? null : toAltSlot(entry, locale)
      return slot !== null && isUnsaved(current, slot) ? [slot] : []
    })
  }, [])
  const saveNow = useCallback(async () => {
    const { drafts: current } = latest.current
    const saved = await Promise.all(
      readUnsavedSlots()
        .filter((slot) => !isHeldBack(current, slot, maxAltLength))
        .map((slot) => saveForLeave(current, slot)),
    )
    return saved.every(Boolean)
  }, [readUnsavedSlots, maxAltLength])
  useGuardedDraft(saveNow, () => {
    const unsaved = readUnsavedSlots()
    const isSlotHeldBack = (slot: AltSlot) =>
      isHeldBack(latest.current.drafts, slot, maxAltLength)
    return {
      isWaiting: unsaved.some((slot) => !isSlotHeldBack(slot)),
      isHeldBack: unsaved.some(isSlotHeldBack),
    }
  })
}
