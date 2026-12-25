import { useCallback, useEffect, useId, useSyncExternalStore } from 'react'

// The fields whose typed text is refused, by id: their label. An Astryx field
// keeps the last valid value behind such text, so nothing may be saved or
// published while one is here.
const fieldsInError = new Map<string, string>()
const listeners = new Set<() => void>()

function report(id: string, label: string | null) {
  if (label === null) {
    fieldsInError.delete(id)
  } else {
    fieldsInError.set(id, label)
  }
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function readFieldInError(): string | null {
  return fieldsInError.values().next().value ?? null
}

export function useFieldInError() {
  return useSyncExternalStore(subscribe, readFieldInError, () => null)
}

/** What a field calls with its error, null once it has none. */
export function useEntryError(label: string) {
  const id = useId()
  useEffect(
    () => () => {
      report(id, null)
    },
    [id],
  )
  return useCallback(
    (error: unknown) => {
      report(id, error === null ? null : label)
    },
    [id, label],
  )
}

/**
 * Reports a field whose text the editor holds back while `isHeld`, as a field
 * reports its own error: the autosave then says what is saved (`invalid`).
 */
export function useHeldField(label: string, isHeld: boolean) {
  const onError = useEntryError(label)
  useEffect(() => {
    onError(isHeld ? label : null)
  }, [onError, isHeld, label])
}
