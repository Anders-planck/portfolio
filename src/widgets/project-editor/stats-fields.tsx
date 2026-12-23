import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import type { ProjectStat } from '../../entities/project/project-draft'
import { MAX_PROJECT_LIST_ITEMS } from '../../entities/project/project-options'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { toMetricReference, toPreviewText } from './metric-text'
import type { MetricChoice, ProjectTabProps } from './project-tab-props'
import { RemoveButton } from './remove-button'
import { useListRowIds } from './use-list-row-ids'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** Astryx has no empty option value: this one stands for "not chosen". */
const NO_METRIC = 'none'

export const EMPTY_STAT: ProjectStat = { label: '', value: '' }

/** The number being composed: the editor holds it across sections. */
export interface NewStat {
  stat: ProjectStat
  onChange: (stat: ProjectStat) => void
}

function NewStatBox({
  newStat,
  metricChoices,
  onAdd,
}: {
  newStat: NewStat
  metricChoices: readonly MetricChoice[]
  onAdd: (stat: ProjectStat) => void
}) {
  const { stat, onChange } = newStat
  const options = [
    { value: NO_METRIC, label: FIELD_COPY.statChoose },
    ...metricChoices.map(({ key, label, display }) => ({
      value: toMetricReference(key),
      label: display === null ? label : `${label} (${display})`,
    })),
  ]
  return (
    <CmsBox>
      <VStack gap={3} width="100%">
        <Heading level={3}>{FIELD_COPY.addStat}</Heading>
        <TextInput
          label={FIELD_COPY.statLabel}
          aria-label={FIELD_COPY.newStatLabel}
          width="100%"
          value={stat.label}
          onChange={(label) => {
            onChange({ ...stat, label })
          }}
        />
        <Selector
          label={FIELD_COPY.statValue}
          aria-label={FIELD_COPY.newStatValue}
          description={FIELD_COPY.statsHelp}
          width="100%"
          options={options}
          value={stat.value || NO_METRIC}
          onChange={(value) => {
            onChange({ ...stat, value: value === NO_METRIC ? '' : value })
          }}
        />
        <Button
          className="self-start"
          icon={<CmsIcon name="plus" />}
          label={FIELD_COPY.addStat}
          onClick={() => {
            onAdd(stat)
            onChange(EMPTY_STAT)
          }}
        />
      </VStack>
    </CmsBox>
  )
}

/** The label and value of a number already in the list. */
function StatEditor({
  stat,
  onChange,
}: {
  stat: ProjectStat
  onChange: (stat: ProjectStat) => void
}) {
  return (
    <VStack
      as="li"
      gap={3}
      className="bg-muted p-4"
      aria-label={FIELD_COPY.editStat}
    >
      <TextInput
        label={FIELD_COPY.statLabel}
        aria-label={FIELD_COPY.openStatLabel}
        width="100%"
        value={stat.label}
        onChange={(label) => {
          onChange({ ...stat, label })
        }}
      />
      <TextInput
        label={FIELD_COPY.statValue}
        aria-label={FIELD_COPY.openStatValue}
        width="100%"
        value={stat.value}
        onChange={(value) => {
          onChange({ ...stat, value })
        }}
      />
    </VStack>
  )
}

function StatRow({
  stat,
  metricChoices,
  isOpen,
  onToggle,
  onRemove,
}: {
  stat: ProjectStat
  metricChoices: readonly MetricChoice[]
  isOpen: boolean
  onToggle: () => void
  onRemove: () => void
}) {
  const name = stat.label === '' ? FIELD_COPY.untitledStat : stat.label
  const shown = toPreviewText(stat.value, metricChoices)
  return (
    <CmsRow
      title={name}
      description={
        <Text type="code" color="secondary">
          {stat.value}
        </Text>
      }
      hasChevron={false}
      isSelected={isOpen}
      onClick={onToggle}
      end={
        <HStack gap={2} align="center">
          {shown !== stat.value && (
            <Text type="body" weight="semibold">
              {shown}
            </Text>
          )}
          <RemoveButton
            label={FIELD_COPY.removeStat(name)}
            onClick={onRemove}
          />
        </HStack>
      }
    />
  )
}

/** The numbers as rows; a row opens its own label and value. */
function StatList({
  content,
  metricChoices,
  onContentChange,
}: ProjectTabProps) {
  const { stats } = content
  const { rowIds, removeRowId } = useListRowIds(stats.length)
  const [openRowId, setOpenRowId] = useState<string | number | null>(null)
  if (stats.length === 0) {
    return <Text type="body">{FIELD_COPY.statsEmpty}</Text>
  }
  return (
    <CmsList label={FIELD_COPY.statsTitle}>
      {stats.flatMap((stat, index) => {
        const rowId = rowIds[index] ?? index
        const isOpen = openRowId === rowId
        const row = (
          <StatRow
            key={rowId}
            stat={stat}
            metricChoices={metricChoices}
            isOpen={isOpen}
            onToggle={() => {
              setOpenRowId(isOpen ? null : rowId)
            }}
            onRemove={() => {
              removeRowId(index)
              onContentChange({ stats: stats.filter((_, at) => at !== index) })
            }}
          />
        )
        const editor = isOpen && (
          <StatEditor
            key={`${String(rowId)}-editor`}
            stat={stat}
            onChange={(changed) => {
              onContentChange({
                stats: stats.map((old, at) => (at === index ? changed : old)),
              })
            }}
          />
        )
        return [row, editor]
      })}
    </CmsList>
  )
}

/**
 * Numeri: the "In breve" figures. A value is a `{{m:key}}` reference to a
 * verified metric, never a number typed by hand (ADR 0004).
 */
export function StatsFields({
  newStat,
  ...props
}: ProjectTabProps & { newStat: NewStat }) {
  const { content, onContentChange } = props
  return (
    <>
      <StatList {...props} />
      {content.stats.length < MAX_PROJECT_LIST_ITEMS && (
        <NewStatBox
          newStat={newStat}
          metricChoices={props.metricChoices}
          onAdd={(stat) => {
            onContentChange({ stats: [...content.stats, stat] })
          }}
        />
      )}
      {/* 44px to the touch and 44px drawn: the text covers its border. TextArea takes no class. */}
      <VStack
        width="100%"
        className="pointer-coarse:**:optional:-my-px pointer-coarse:**:optional:min-h-11! pointer-coarse:**:optional:pt-2.25!"
      >
        <TextArea
          label={FIELD_COPY.sourceText}
          description={FIELD_COPY.sourceTextHelp}
          rows={1}
          value={content.sourceText}
          onChange={(sourceText) => {
            onContentChange({ sourceText })
          }}
        />
      </VStack>
    </>
  )
}
