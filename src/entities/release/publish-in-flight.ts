import { useSyncExternalStore } from 'react'

let running = 0
const listeners = new Set<() => void>()

function count(by: number) {
  running += by
  for (const listener of listeners) {
    listener()
  }
}

/** Runs a publish so that the buttons sharing its documents wait for it. */
export async function trackPublish<T>(publish: () => Promise<T>): Promise<T> {
  count(1)
  try {
    return await publish()
  } finally {
    count(-1)
  }
}

/** Whether a publish is on its way, from anywhere in the CMS. */
export function useIsPublishing(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => running > 0,
    () => false,
  )
}
