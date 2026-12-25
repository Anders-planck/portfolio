import { useCallback, useEffect, useRef, useState } from 'react'

import type { SaveState } from '../../entities/draft/use-draft-autosave'

// One object: a new one each render would be reported to the screen without
// end (`useReportSave`).
const INVALID: SaveState = { kind: 'invalid' }

/**
 * The save state as Profilo says it: a field in error has the one status of
 * the CMS, «Non salvato: correggi il campo segnato» (decisioni 4g), not the
 * autosave's older words, which Progetto still uses.
 */
export function toProfileSaveState(saveState: SaveState): SaveState {
  return saveState.kind === 'blocked' ? INVALID : saveState
}

/** Where an editor mounted below says how its saving goes. */
export interface SaveReport {
  onSaveState: (saveState: SaveState | null) => void
  retryRef: { current: () => void }
}

/**
 * The autosave of an editor that is mounted again per document and language,
 * held by what stays on the screen: null until the editor says otherwise.
 */
export function useReportedSave() {
  const [saveState, setSaveState] = useState<SaveState | null>(null)
  const retryRef = useRef<() => void>(() => undefined)
  const retry = useCallback(() => {
    retryRef.current()
  }, [])
  return {
    saveState,
    retry,
    report: { onSaveState: setSaveState, retryRef },
  }
}

/** The editor's side of `useReportedSave`. */
export function useReportSave(
  { onSaveState, retryRef }: SaveReport,
  saveState: SaveState,
  retry: () => void,
) {
  useEffect(() => {
    retryRef.current = retry
  })
  useEffect(() => {
    onSaveState(saveState)
    return () => {
      onSaveState(null)
    }
  }, [onSaveState, saveState])
}
