import { ENTRY_OBSERVER_OPTIONS } from './reveal-on-entry'

/**
 * A ref: marks the element `data-revealed="true"` once it comes into view.
 * Where the layout is linear, the entrances inside it wait for that
 * (globals.css).
 */
export function markOnEntry(element: HTMLElement | null) {
  if (element === null) {
    return undefined
  }
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      element.dataset.revealed = 'true'
      observer.disconnect()
    }
  }, ENTRY_OBSERVER_OPTIONS)
  observer.observe(element)
  return () => {
    observer.disconnect()
  }
}
