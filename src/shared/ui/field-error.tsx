import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { CmsIcon } from './cms/cms-icon'

/** What is wrong, red with its icon (the boards' «Errori nei campi»). */
export function FieldError({
  id,
  isRowLine = false,
  children,
}: {
  id?: string
  /** A row's error is as large as the row's own lines, not a field's hint. */
  isRowLine?: boolean
  children: string
}) {
  return (
    <HStack gap={1.5} align="start" className="text-(--color-error)">
      <CmsIcon name="error" size="xs" />
      <Text
        type="supporting"
        {...(!isRowLine && { size: 'xsm' })}
        color="inherit"
        className="leading-(--cms-hint-leading)"
        id={id}
      >
        {children}
      </Text>
    </HStack>
  )
}
