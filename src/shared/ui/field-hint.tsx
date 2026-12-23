import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { type ReactNode, useId } from 'react'

/**
 * A field with its hint under it, as the boards set it (Astryx puts a
 * description above). The hint describes the group; a field that takes
 * `aria-describedby` (`TextArea`) gets the hint's id too.
 */
export function FieldHint({
  hint,
  children,
}: {
  hint: string
  children: (hintId: string) => ReactNode
}) {
  const hintId = useId()
  return (
    <VStack gap={1.5} role="group" aria-describedby={hintId}>
      {children(hintId)}
      <Text type="supporting" size="xsm" color="secondary" id={hintId}>
        {hint}
      </Text>
    </VStack>
  )
}
