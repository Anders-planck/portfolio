import { Center } from '@astryxdesign/core/Center'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

/**
 * The square that leads a row: two or three characters on grey (`Aa`, `01`),
 * or an element of the screen's own centred in the same place.
 */
export function CmsMark({ mark }: { mark: ReactNode }) {
  if (typeof mark !== 'string') {
    return <Center className="size-10">{mark}</Center>
  }
  return (
    <Center className="bg-muted size-10 rounded-md">
      <Text type="body" size="xsm" weight="semibold">
        {mark}
      </Text>
    </Center>
  )
}
