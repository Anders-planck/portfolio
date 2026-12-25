import { VStack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

/**
 * A word of the site the owner may replace. While none is written the field
 * shows the built-in one, which is never stored; one emptied stays empty
 * while it is retyped. Past `maxLength` the word is cut, unless the field can
 * hold it back (`onHeldChange`): then it stays whole, marked, and unsaved.
 */
export function LabelField({
  label,
  isLabelHidden = false,
  description,
  stored,
  builtIn,
  maxLength,
  held,
  errorId,
  onHeldChange,
  onChange,
}: {
  label: string
  isLabelHidden?: boolean
  description?: string
  stored: string
  builtIn: string
  maxLength: number
  /** The word past the limit, held back from `stored` until it is shortened. */
  held?: string | undefined
  /** What says why the held word is not saved. */
  errorId?: string
  onHeldChange?: (word: string | null) => void
  onChange: (word: string) => void
}) {
  // The stored word is the value, so one written from outside shows at once.
  const [isEmptied, setEmptied] = useState(false)
  const word = held ?? (stored || (isEmptied ? '' : builtIn))
  return (
    <VStack gap={1}>
      <TextInput
        label={label}
        isLabelHidden={isLabelHidden}
        {...(description !== undefined && { description })}
        placeholder={builtIn}
        // As the mockup's input: the column sets its width, not the input.
        containerClassName="[&_input]:w-full"
        value={word}
        {...(held !== undefined && {
          status: { type: 'error' },
          'aria-describedby': errorId,
        })}
        onChange={(value) => {
          if (onHeldChange !== undefined && value.length > maxLength) {
            onHeldChange(value)
            return
          }
          if (held !== undefined) {
            onHeldChange?.(null)
          }
          const next = value.slice(0, maxLength)
          setEmptied(next === '')
          onChange(next === builtIn ? '' : next)
        }}
      />
    </VStack>
  )
}
