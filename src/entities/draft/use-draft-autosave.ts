import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useIsOnline } from '../../shared/ui/cms/use-is-online'
import { useFieldInError } from './entry-errors'
import { useGuardedDraft } from './leave-guard'

/** Typing pauses this long before an edit is saved. */
export const AUTOSAVE_DELAY_MS = 800

/**
 * Where the owner's edits are (resolution 14: saving is automatic). `saved`
 * carries the time of the last save, null if the draft was never saved.
 */
export type SaveState =
  | { kind: 'saved'; savedAt: number | null }
  | { kind: 'unsaved' }
  | { kind: 'saving' }
  | { kind: 'failed' }
  /**
   * A marked field's text is not saved: the one status of the CMS (TStati).
   * Where only that field waits, what is saved can still be used.
   */
  | { kind: 'invalid' }
  /**
   * A text changed in another tab while this one was typed: its saves wait
   * for the owner's choice; `noun` names it («sintesi»).
   */
  | { kind: 'paused'; noun: string }
  /**
   * No network: what is typed stays and is saved when it returns.
   * `isWaiting` while something typed is not saved yet.
   */
  | { kind: 'offline'; isWaiting: boolean }

/**
 * What is saved can be previewed, published, or left for another locale;
 * a text held back (invalid, or paused for a choice) waits above the editor.
 * A paused text still lets the rest be previewed and left; the note does not
 * publish it until the owner chooses.
 */
export function isSavedDraftUsable(saveState: SaveState) {
  return (
    saveState.kind === 'saved' ||
    saveState.kind === 'invalid' ||
    saveState.kind === 'paused' ||
    (saveState.kind === 'offline' && !saveState.isWaiting)
  )
}

export interface DraftAutosaveOptions<Edit> {
  /** Saves one merged edit; keep it stable (useCallback) between renders. */
  saveEdit: (edit: Edit) => Promise<{ savedAt: number }>
  /** Folds a newer edit into the one still waiting. */
  mergeEdits: (pending: Edit | null, next: Edit) => Edit
  lastSavedAt: number | null
  /** Told of a failed save; it can arrive after the editor is gone. */
  onError?: (() => void) | undefined
  /**
   * A text the editor keeps out of its saves (a conflict waiting for the
   * owner's choice): leaving now would drop it.
   */
  isHeldBack?: () => boolean
}

/**
 * Saves a draft's edits a moment after the owner stops typing, one save at
 * a time; edits made during a save wait for the next one. A failed save
 * keeps its edit and is retried by `retry` or by the next edit. Every CMS
 * editor saves through it, with its own `saveEdit`.
 */
export function useDraftAutosave<Edit>({
  saveEdit,
  mergeEdits,
  lastSavedAt,
  onError,
  isHeldBack,
}: DraftAutosaveOptions<Edit>) {
  const [saveState, setSaveState] = useState<SaveState>({
    kind: 'saved',
    savedAt: lastSavedAt,
  })
  const pendingEdit = useRef<Edit | null>(null)
  const isSaving = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // The save under way, with the ones it goes on to: false if one failed.
  const running = useRef(Promise.resolve(true))
  const hasFailed = useRef(false)

  const saveNow = useCallback((): Promise<boolean> => {
    clearTimer(timer)
    const edit = pendingEdit.current
    if (isSaving.current) {
      return running.current
    }
    if (edit === null) {
      return Promise.resolve(true)
    }
    pendingEdit.current = null
    isSaving.current = true
    setSaveState({ kind: 'saving' })
    const save = async () => {
      try {
        const { savedAt } = await saveEdit(edit)
        isSaving.current = false
        hasFailed.current = false
        // Edits typed while this save ran are waiting in the ref.
        if (readPendingEdit(pendingEdit) === null) {
          setSaveState({ kind: 'saved', savedAt })
          return true
        }
        setSaveState({ kind: 'unsaved' })
        return await saveNow()
      } catch {
        isSaving.current = false
        hasFailed.current = true
        const waiting = readPendingEdit(pendingEdit)
        pendingEdit.current =
          waiting === null ? edit : mergeEdits(edit, waiting)
        setSaveState({ kind: 'failed' })
        onError?.()
        return false
      }
    }
    running.current = save()
    return running.current
  }, [saveEdit, mergeEdits, onError])

  useGuardedDraft(saveNow, () => ({
    isWaiting: isSaving.current || pendingEdit.current !== null,
    isHeldBack: isHeldBack?.() ?? false,
  }))

  const queueEdit = useCallback(
    (edit: Edit) => {
      pendingEdit.current = mergeEdits(pendingEdit.current, edit)
      if (!isSaving.current) {
        setSaveState({ kind: 'unsaved' })
      }
      clearTimer(timer)
      timer.current = setTimeout(() => {
        void saveNow()
      }, AUTOSAVE_DELAY_MS)
    },
    [saveNow, mergeEdits],
  )

  // The network back sends what waits, a save refused without it included.
  const isOnline = useIsOnline()
  useEffect(() => {
    if (isOnline && (hasFailed.current || pendingEdit.current !== null)) {
      void saveNow()
    }
  }, [isOnline, saveNow])

  // Leaving the screen saves what is still waiting.
  useEffect(
    () => () => {
      void saveNow()
    },
    [saveNow],
  )

  return {
    saveState: useShownSaveState(saveState, isOnline),
    queueEdit,
    retry: () => {
      void saveNow()
    },
  }
}

/**
 * The state the status shows: no network, or a field in error, says more
 * than a save that went through. The same object until something changes:
 * an effect that reports it to the screen would otherwise redraw the screen
 * without end.
 */
function useShownSaveState(saveState: SaveState, isOnline: boolean) {
  const fieldInError = useFieldInError()
  return useMemo<SaveState>(() => {
    if (!isOnline) {
      return { kind: 'offline', isWaiting: saveState.kind !== 'saved' }
    }
    // A field in error never hands on its text: the rest is saved (4g).
    if (fieldInError === null || saveState.kind !== 'saved') {
      return saveState
    }
    return { kind: 'invalid' }
  }, [fieldInError, isOnline, saveState])
}

// A function, so the type checker does not keep the narrowing it made
// before the `await`: the ref can change while a save runs.
function readPendingEdit<Edit>(pendingEdit: { current: Edit | null }) {
  return pendingEdit.current
}

function clearTimer(timer: { current: ReturnType<typeof setTimeout> | null }) {
  if (timer.current !== null) {
    clearTimeout(timer.current)
    timer.current = null
  }
}
