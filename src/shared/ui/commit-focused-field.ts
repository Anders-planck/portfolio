/**
 * Takes the focus off the field that has it, so that a value the field keeps
 * until it is left (a number or a date being typed) reaches its draft first.
 * Returns the field, to give the focus back to if the owner stays.
 */
export function commitFocusedField(): HTMLElement | null {
  const field = document.activeElement
  if (!(field instanceof HTMLElement) || field === document.body) {
    return null
  }
  field.blur()
  return field
}
