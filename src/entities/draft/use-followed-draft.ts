import { useState } from 'react'

/**
 * A form's copy of the saved draft. It follows what is saved elsewhere while
 * nothing typed here waits to be saved, so an old text never overwrites it.
 */
export function useFollowedDraft<T extends object>(saved: T, isSaved: boolean) {
  const [state, setState] = useState({ seen: saved, value: saved })
  if (isSaved && state.seen !== saved) {
    setState({ seen: saved, value: saved })
  }
  const edit = (change: Partial<T>) => {
    setState((current) => ({
      ...current,
      value: { ...current.value, ...change },
    }))
  }
  return [state.value, edit] as const
}
