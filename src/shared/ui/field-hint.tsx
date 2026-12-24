import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { type ReactNode, useId } from 'react'

import { CmsIcon } from './cms/cms-icon'

/**
 * A field with its hint under it, as the boards set it (Astryx puts a
 * description above). The hint describes the group; a field that takes
 * `aria-describedby` (`TextArea`) gets the hint's id too.
 */
export function FieldHint({
  hint,
  isError = false,
  children,
}: {
  /** None for now: the field keeps its place in the tree all the same. */
  hint: string | null
  /** The field's error, red with its icon (the boards' «Errori nei campi»). */
  isError?: boolean
  children: (hintId: string | undefined) => ReactNode
}) {
  const hintId = useId()
  const shownId = hint === null ? undefined : hintId
  return (
    <VStack gap={1.5} role="group" aria-describedby={shownId}>
      {children(shownId)}
      {hint !== null &&
        (isError ? (
          <HStack gap={1.5} align="start" className="text-(--color-error)">
            <CmsIcon name="error" size="xs" />
            <Text
              type="supporting"
              size="xsm"
              color="inherit"
              className="leading-(--cms-hint-leading)"
              id={hintId}
            >
              {hint}
            </Text>
          </HStack>
        ) : (
          <Text type="supporting" size="xsm" color="secondary" id={hintId}>
            {hint}
          </Text>
        ))}
    </VStack>
  )
}
