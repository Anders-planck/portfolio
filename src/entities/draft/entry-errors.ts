import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useSyncExternalStore,
} from 'react'

// The fields whose typed text is refused, by id: their label, and the part of
// the page they sit in (`FieldErrorScope`, null outside one). An Astryx field
// keeps the last valid value behind such text, so nothing may be saved or
// published while one is here.
const fieldsInError = new Map<string, { label: string; scope: string | null }>()
const listeners = new Set<() => void>()

/**
 * A part of the page with its own autosave (a step's panel): inside it, the
 * status speaks only of its own fields. Outside, every field counts.
 */
export const FieldErrorScope = createContext<string | null>(null)

function report(id: string, label: string | null, scope: string | null) {
  if (label === null) {
    fieldsInError.delete(id)
  } else {
    fieldsInError.set(id, { label, scope })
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

export function readFieldInError(scope: string | null = null): string | null {
  for (const field of fieldsInError.values()) {
    if (scope === null || field.scope === scope) {
      return field.label
    }
  }
  return null
}

export function useFieldInError() {
  const scope = useContext(FieldErrorScope)
  return useSyncExternalStore(
    subscribe,
    () => readFieldInError(scope),
    () => null,
  )
}

/** What a field calls with its error, null once it has none. */
export function useEntryError(label: string) {
  const id = useId()
  const scope = useContext(FieldErrorScope)
  useEffect(
    () => () => {
      report(id, null, null)
    },
    [id],
  )
  return useCallback(
    (error: unknown) => {
      report(id, error === null ? null : label, scope)
    },
    [id, label, scope],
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
