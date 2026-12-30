/** How long the reader does nothing before the page counts as still. */
const REST_AFTER_MS = 60_000

const ACTIVITY_EVENTS = [
  'pointermove',
  'pointerdown',
  'touchmove',
  'keydown',
  'wheel',
  'scroll',
] as const

/**
 * Calls `onRest` the first time the reader does nothing for a minute with the
 * page in view and a network, then `onReturn` at their next move. Once per visit: a reader
 * who thinks is not told twice. Returns how to stop watching.
 */
export function watchFirstRest({
  onRest,
  onReturn,
}: {
  onRest: () => void
  onReturn: () => void
}): () => void {
  const watching = new AbortController()
  let isResting = false
  const rest = () => {
    // Offline, the strip of the portrait at rest could not come.
    if (document.hidden || !navigator.onLine) {
      return
    }
    isResting = true
    onRest()
  }
  let timer = setTimeout(rest, REST_AFTER_MS)
  const noteActivity = () => {
    // Leaving the page is no return to it.
    if (isResting && document.hidden) {
      return
    }
    clearTimeout(timer)
    if (isResting) {
      watching.abort()
      onReturn()
      return
    }
    timer = setTimeout(rest, REST_AFTER_MS)
  }
  const options = { passive: true, signal: watching.signal }
  ACTIVITY_EVENTS.forEach((name) => {
    window.addEventListener(name, noteActivity, options)
  })
  document.addEventListener('visibilitychange', noteActivity, options)
  return () => {
    clearTimeout(timer)
    watching.abort()
  }
}
