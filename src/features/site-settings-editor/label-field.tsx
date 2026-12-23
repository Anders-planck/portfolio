import { VStack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

/**
 * A word of the site the owner may replace. While none is written the field
 * shows the built-in one, which is never stored; one emptied stays empty
 * while it is retyped.
 */
export function LabelField({
  label,
  isLabelHidden = false,
  description,
  stored,
  builtIn,
  maxLength,
  onChange,
}: {
  label: string
  isLabelHidden?: boolean
  description?: string
  stored: string
  builtIn: string
  maxLength: number
  onChange: (word: string) => void
}) {
  // The stored word is the value, so one written from outside shows at once.
  const [isEmptied, setEmptied] = useState(false)
  const word = stored || (isEmptied ? '' : builtIn)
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
        onChange={(value) => {
          const next = value.slice(0, maxLength)
          setEmptied(next === '')
          onChange(next === builtIn ? '' : next)
        }}
      />
    </VStack>
  )
}
