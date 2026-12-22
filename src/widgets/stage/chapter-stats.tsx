import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toUpClasses } from './chapter-entrance'

/** The "In breve" figures: white cards two across (mockups ProgettoView, Percorso). */
export function ChapterStats({
  label,
  stats,
}: {
  /** Names the list. */
  label: string
  stats: readonly { label: string; value: string }[]
}) {
  return (
    <Stack
      as="dl"
      aria-label={label}
      className="mt-6 grid grid-cols-2 gap-4 max-lg:gap-2"
    >
      {stats.map((stat, statIndex) => (
        <Stack
          key={`${stat.label}#${String(statIndex)}`}
          gap={0}
          padding={4}
          className={`rounded-lg bg-surface ${toUpClasses('stats', statIndex)}`}
        >
          <Stack as="dt">
            <Text size="sm" color="secondary">
              {stat.label}
            </Text>
          </Stack>
          <Stack as="dd" className="m-0">
            <Text size="xl" weight="bold" className="max-lg:leading-step-title">
              {stat.value}
            </Text>
          </Stack>
        </Stack>
      ))}
    </Stack>
  )
}
