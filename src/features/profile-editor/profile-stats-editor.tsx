import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { ProfileStat } from '../../entities/profile/profile-draft'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'

const STATS_COPY = CMS_PERCORSO_MESSAGES.header.stats

/**
 * The stats under Percorso's lead, in the order the page shows them. A
 * value is a metric reference (`{{m:key}}`) or plain text; the publish rules
 * refuse a figure typed by hand (ADR 0004). Rows move up and down with
 * buttons (resolution 18). Each change hands back the whole list.
 */
export function ProfileStatsEditor({
  stats,
  maxStats,
  onChange,
}: {
  stats: readonly ProfileStat[]
  maxStats: number
  onChange: (stats: ProfileStat[]) => void
}) {
  const replaceStat = (index: number, stat: ProfileStat) => {
    onChange(stats.map((current, at) => (at === index ? stat : current)))
  }
  const moveStat = (from: number, to: number) => {
    const stat = stats[from]
    if (stat === undefined) {
      return
    }
    const rest = stats.filter((_, at) => at !== from)
    onChange([...rest.slice(0, to), stat, ...rest.slice(to)])
  }

  return (
    <VStack gap={3}>
      <Heading level={3}>{STATS_COPY.title}</Heading>
      {stats.length === 0 && <Text type="body">{STATS_COPY.empty}</Text>}
      {stats.map((stat, index) => {
        const name = stat.label === '' ? STATS_COPY.untitled : stat.label
        return (
          // Rows have no id of their own; the position is the identity.
          <HStack key={index} gap={2} align="end">
            <TextInput
              label={STATS_COPY.label}
              value={stat.label}
              onChange={(label) => {
                replaceStat(index, { ...stat, label })
              }}
            />
            <TextInput
              label={STATS_COPY.value}
              value={stat.value}
              onChange={(value) => {
                replaceStat(index, { ...stat, value })
              }}
            />
            <Button
              size="sm"
              label={STATS_COPY.moveUp(name)}
              isDisabled={index === 0}
              onClick={() => {
                moveStat(index, index - 1)
              }}
            />
            <Button
              size="sm"
              label={STATS_COPY.moveDown(name)}
              isDisabled={index === stats.length - 1}
              onClick={() => {
                moveStat(index, index + 1)
              }}
            />
            <Button
              size="sm"
              variant="destructive"
              label={STATS_COPY.remove(name)}
              onClick={() => {
                onChange(stats.filter((_, at) => at !== index))
              }}
            />
          </HStack>
        )
      })}
      <Button
        label={STATS_COPY.add}
        isDisabled={stats.length >= maxStats}
        onClick={() => {
          onChange([...stats, { label: '', value: '' }])
        }}
      />
    </VStack>
  )
}
