import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import type { ProfileStat } from '../../entities/profile/profile-draft'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { ReorderButtons } from './reorder-buttons'

const STATS_COPY = CMS_PERCORSO_MESSAGES.header.stats
const REFERENCE = /^\{\{m:([^}]+)\}\}$/

/** What each metric reads today, by key. */
export type MetricDisplays = Readonly<Record<string, string>>

/**
 * The stats under Percorso's lead, in the order the page shows them. A
 * value is a metric reference (`{{m:key}}`) or plain text; the publish rules
 * refuse a figure typed by hand (ADR 0004). A row opens its two fields and
 * the buttons that move it (resolution 18). Each change hands back the
 * whole list.
 */
export function ProfileStatsEditor({
  stats,
  maxStats,
  metricDisplays,
  onChange,
}: {
  stats: readonly ProfileStat[]
  maxStats: number
  metricDisplays: MetricDisplays
  onChange: (stats: ProfileStat[]) => void
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const open = openIndex === null ? undefined : stats[openIndex]
  const toName = (stat: ProfileStat) =>
    stat.label === '' ? STATS_COPY.untitled : stat.label

  return (
    <VStack gap={2}>
      <HStack justify="between" align="center">
        <Text type="body" size="sm" weight="semibold">
          {STATS_COPY.title}
        </Text>
        <Text type="supporting" size="xsm" color="secondary">
          {STATS_COPY.max(maxStats)}
        </Text>
      </HStack>
      {stats.length === 0 ? (
        <Text type="body">{STATS_COPY.empty}</Text>
      ) : (
        <CmsList label={STATS_COPY.title}>
          {stats.map((stat, index) => (
            // Rows have no id of their own; the position is the identity.
            <CmsRow
              key={index}
              title={toName(stat)}
              description={
                <Text type="code" color="secondary">
                  {stat.value}
                </Text>
              }
              isSelected={index === openIndex}
              hasChevron={false}
              onClick={() => {
                setOpenIndex(index === openIndex ? null : index)
              }}
              end={
                <HStack align="center" gap={2}>
                  <Text type="body" weight="semibold">
                    {metricDisplays[REFERENCE.exec(stat.value)?.[1] ?? '']}
                  </Text>
                  <Button
                    isIconOnly
                    icon={<CmsIcon name="close" />}
                    label={STATS_COPY.remove(toName(stat))}
                    onClick={() => {
                      setOpenIndex(null)
                      onChange(stats.filter((_, at) => at !== index))
                    }}
                  />
                </HStack>
              }
            />
          ))}
        </CmsList>
      )}
      {open !== undefined && openIndex !== null && (
        <OpenStat
          stats={stats}
          index={openIndex}
          name={toName(open)}
          onMoved={setOpenIndex}
          onChange={onChange}
        />
      )}
      <HStack>
        <Button
          icon={<CmsIcon name="plus" />}
          label={STATS_COPY.add}
          isDisabled={stats.length >= maxStats}
          onClick={() => {
            setOpenIndex(stats.length)
            onChange([...stats, { label: '', value: '' }])
          }}
        />
      </HStack>
    </VStack>
  )
}

/** The fields of the stat whose row is chosen, and its moves. */
function OpenStat({
  stats,
  index,
  name,
  onMoved,
  onChange,
}: {
  stats: readonly ProfileStat[]
  index: number
  name: string
  onMoved: (index: number) => void
  onChange: (stats: ProfileStat[]) => void
}) {
  const stat = stats[index]
  if (stat === undefined) {
    return null
  }
  const edit = (change: Partial<ProfileStat>) => {
    onChange(
      stats.map((current, at) =>
        at === index ? { ...current, ...change } : current,
      ),
    )
  }
  return (
    <CmsBox>
      <HStack align="center" className="w-full">
        <StackItem size="fill">
          <Text type="body" weight="semibold">
            {name}
          </Text>
        </StackItem>
        <ReorderButtons
          items={stats}
          index={index}
          upLabel={STATS_COPY.moveUp(name)}
          downLabel={STATS_COPY.moveDown(name)}
          onChange={(next) => {
            onMoved(next.indexOf(stat))
            onChange(next)
          }}
        />
      </HStack>
      <Grid columns={1} gap={3} className="w-full">
        <TextInput
          label={STATS_COPY.label}
          value={stat.label}
          onChange={(label) => {
            edit({ label })
          }}
        />
        <TextInput
          label={STATS_COPY.value}
          value={stat.value}
          onChange={(value) => {
            edit({ value })
          }}
        />
      </Grid>
    </CmsBox>
  )
}
