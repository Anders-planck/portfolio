import { ENTRY_OBSERVER_OPTIONS, isBelowViewport } from './reveal-on-entry'

/** The mobile boards' width: from 1024px up nothing waits. */
const PHONE_MEDIA_QUERY = '(width < 64rem)'

/**
 * A ref: on a phone, holds the entrances of a part that starts below the fold
 * until it comes into view (`data-revealed`, mobile boards). The first screen
 * plays from CSS without waiting for it, and without script nothing is held.
 */
export function markOnEntry(element: HTMLElement | null) {
  if (
    element === null ||
    !window.matchMedia(PHONE_MEDIA_QUERY).matches ||
    !isBelowViewport(element)
  ) {
    return undefined
  }
  // Already played out of sight: back to their first frame.
  const entrances = element.getAnimations({ subtree: true })
  entrances.forEach((entrance) => {
    entrance.pause()
    entrance.currentTime = 0
  })
  element.dataset.revealed = 'false'
  const show = () => {
    element.dataset.revealed = 'true'
    entrances.forEach((entrance) => {
      entrance.play()
    })
  }
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect()
      show()
    }
  }, ENTRY_OBSERVER_OPTIONS)
  observer.observe(element)
  return () => {
    observer.disconnect()
    show()
  }
}
