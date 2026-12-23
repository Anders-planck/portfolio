/**
 * The boards draw no "Obbligatorio" beside a field, so the input only says it
 * to assistive technology: the fields' `isRequired` would print the word.
 */
export function markRequired(element: HTMLElement | null) {
  element?.setAttribute('aria-required', 'true')
}
