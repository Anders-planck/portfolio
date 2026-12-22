import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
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
  help,
  stored,
  builtIn,
  maxLength,
  onChange,
}: {
  label: string
  isLabelHidden?: boolean
  help?: string
  stored: string
  builtIn: string
  maxLength: number
  onChange: (word: string) => void
}) {
  const [word, setWord] = useState(stored || builtIn)
  return (
    <VStack gap={1}>
      <TextInput
        label={label}
        isLabelHidden={isLabelHidden}
        placeholder={builtIn}
        // As the mockup's input: the column sets its width, not the input.
        containerClassName="[&_input]:w-full"
        value={word}
        onChange={(value) => {
          const next = value.slice(0, maxLength)
          setWord(next)
          onChange(next === builtIn ? '' : next)
        }}
      />
      {help === undefined ? null : (
        <Text type="supporting" as="p">
          {help}
        </Text>
      )}
    </VStack>
  )
}
