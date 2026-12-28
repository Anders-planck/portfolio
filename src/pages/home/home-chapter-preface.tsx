import { Stack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'

import type { HomeSection } from '../../entities/home/home-query-options'
import { usePlainText } from '../../entities/metric/use-plain-text'

/**
 * What stands above the opening's heading: the status pill, with a dot while
 * the owner is available (mockup Home). Nothing for a chapter whose source
 * brings no status.
 */
export function HomeChapterPreface({ section }: { section: HomeSection }) {
  const toText = usePlainText()
  if (section.kind !== 'profile') {
    return null
  }
  return (
    <Stack
      direction="horizontal"
      align="center"
      gap={2}
      className="w-fit rounded-full bg-neutral px-3 py-1"
    >
      {section.isAvailable && (
        <StatusDot
          className="size-2"
          variant="success"
          label={toText(section.availabilityLabel)}
        />
      )}
      <Text size="sm" weight="semibold">
        {toText(section.statusLabel)}
      </Text>
    </Stack>
  )
}
