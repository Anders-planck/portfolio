import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'
import { useId } from 'react'

/**
 * A field with its help under it, as the CMS boards set it: Astryx puts a
 * field's `description` above the input. `children` takes the help's id, for
 * the field's `aria-describedby`.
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
    <VStack gap={1.5} className="min-w-0">
      {children(hintId)}
      <Text type="supporting" color="secondary" as="p" id={hintId}>
        {hint}
      </Text>
    </VStack>
  )
}
