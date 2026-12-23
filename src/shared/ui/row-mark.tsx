import { Center } from '@astryxdesign/core/Center'
import { Text } from '@astryxdesign/core/Text'

/** The square before a row's title: a number or a sign. */
export function RowMark({ mark, tone }: { mark: string; tone: string }) {
  return (
    <Center aria-hidden className={`size-10 rounded-md border ${tone}`}>
      <Text type="body" size="xsm" weight="semibold" color="inherit">
        {mark}
      </Text>
    </Center>
  )
}
