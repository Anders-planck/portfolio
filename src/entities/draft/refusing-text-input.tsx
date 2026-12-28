import { TextInput } from '@astryxdesign/core/TextInput'
import { type ComponentProps, useEffect, useState } from 'react'

import { useEntryError } from './entry-errors'

/**
 * A text field whose refused text stays on screen with why and is never
 * handed on, as the email (`email-input.tsx`): the saved text stays until it
 * is corrected. Empty text is always handed on.
 */
export function RefusingTextInput({
  value,
  isAccepted,
  refusal,
  onChange,
  ...input
}: Omit<ComponentProps<typeof TextInput>, 'status'> & {
  value: string
  isAccepted: (text: string) => boolean
  refusal: string
  onChange: (text: string) => void
}) {
  const [state, setState] = useState({ seen: value, text: value })
  // Saved elsewhere, or another row moved here: show it.
  if (state.seen !== value) {
    setState({ seen: value, text: value })
  }
  const isRefused = state.text !== '' && !isAccepted(state.text)
  const onEntryError = useEntryError(input['aria-label'] ?? input.label)
  useEffect(() => {
    onEntryError(isRefused ? refusal : null)
  }, [isRefused, onEntryError, refusal])

  return (
    <TextInput
      {...input}
      value={state.text}
      {...(isRefused && {
        status: { type: 'error' as const, message: refusal },
      })}
      onChange={(text) => {
        setState({ seen: value, text })
        if (text === '' || isAccepted(text)) {
          onChange(text)
        }
      }}
    />
  )
}
