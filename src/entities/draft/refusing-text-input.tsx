import { TextInput } from '@astryxdesign/core/TextInput'
import { type ComponentProps, useEffect } from 'react'

import { useEntryError } from './entry-errors'
import { useHeldText } from './held-texts'

/**
 * A text field whose refused text stays on screen with why and is never
 * handed on: the saved text stays until it is corrected. Empty text is
 * always handed on. The page holds the refused text by `field`
 * (`HeldTexts`), so it outlives a locale switch and a closed panel.
 */
export function RefusingTextInput({
  field,
  value,
  isAccepted,
  refusal,
  onChange,
  ...input
}: Omit<ComponentProps<typeof TextInput>, 'status'> & {
  /** The field's path, as the page holds its refused text. */
  field: string
  value: string
  isAccepted: (text: string) => boolean
  refusal: string
  onChange: (text: string) => void
}) {
  const label = input['aria-label'] ?? input.label
  const [held, setHeld] = useHeldText(field)
  // Saved elsewhere, or another row moved here: the held text is let go.
  const isStale = held !== null && held.seen !== value
  useEffect(() => {
    if (isStale) {
      setHeld(null)
    }
  }, [isStale, setHeld])
  const text = held === null || isStale ? value : held.text
  const isRefused = text !== '' && !isAccepted(text)
  const onEntryError = useEntryError(label)
  useEffect(() => {
    onEntryError(isRefused ? refusal : null)
  }, [isRefused, onEntryError, refusal])

  return (
    <TextInput
      {...input}
      value={text}
      {...(isRefused && {
        status: { type: 'error' as const, message: refusal },
      })}
      onChange={(typed) => {
        if (typed === '' || isAccepted(typed)) {
          setHeld(null)
          onChange(typed)
        } else {
          setHeld({ seen: value, text: typed, label })
        }
      }}
    />
  )
}
