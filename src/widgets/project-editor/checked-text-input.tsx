import { TextInput } from '@astryxdesign/core/TextInput'
import { useEffect, useRef } from 'react'

import type { ProjectTabProps } from './project-tab-props'

/**
 * A one-line field whose text must pass `isAccepted` (or be empty) to be
 * saved, as the email in Contatti: refused text stays in the field with
 * `refusal` under it, is kept by the page (`onHold`) and never saved. A block
 * Controlli finds on the saved text is said the same way, and a row of
 * Controlli that leads here gives it the focus.
 */
export function CheckedTextInput({
  field,
  label,
  value,
  isAccepted,
  refusal,
  onAccept,
  held,
  onHold,
  fieldErrors,
  reachedField,
  placeholder,
  description,
}: Pick<ProjectTabProps, 'held' | 'onHold' | 'fieldErrors' | 'reachedField'> & {
  /** The field's path, as the hold and the findings name it. */
  field: string
  label: string
  value: string
  isAccepted: (text: string) => boolean
  refusal: string
  onAccept: (text: string) => void
  placeholder?: string | undefined
  description?: string | undefined
}) {
  const input = useRef<HTMLInputElement>(null)
  // On opening: the field takes the focus and the panel leaves it there.
  useEffect(() => {
    if (reachedField === field) {
      input.current?.focus()
    }
  }, [reachedField, field])
  const heldText = held?.[field]
  const error = heldText === undefined ? fieldErrors?.[field] : refusal
  return (
    <TextInput
      ref={input}
      label={label}
      value={heldText ?? value}
      {...(placeholder !== undefined && { placeholder })}
      {...(description !== undefined && { description })}
      {...(error !== undefined && {
        status: { type: 'error' as const, message: error },
      })}
      onChange={(text) => {
        const isSaved = text === '' || isAccepted(text)
        onHold?.(field, isSaved ? null : text)
        if (isSaved) {
          onAccept(text)
        }
      }}
    />
  )
}
