import { Center } from '@astryxdesign/core/Center'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { ReactNode } from 'react'

import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { AiFields } from './ai-fields'
import { ArchitectureFields } from './architecture-fields'
import { CardFields } from './card-fields'
import { LimitsFields } from './limits-fields'
import { toAiShareFigures, toPreviewText } from './metric-text'
import { ProblemFields } from './problem-fields'
import type { ProjectTabProps } from './project-tab-props'
import { type PageAddress, SeoFields } from './seo-fields'
import { SlabFields, toSlabNumber } from './slab-fields'
import { type NewStat, StatsFields } from './stats-fields'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor
const SUMMARY_COPY = EDITOR_COPY.summaries

export type ProjectSectionId = keyof typeof EDITOR_COPY.sections | 'checks'

/** One row of the editor and what its panel shows. */
export interface ProjectSection {
  id: ProjectSectionId
  mark: ReactNode
  title: string
  /** The shorter word of the previous and next buttons. */
  step: string
  summary: string
  description: string
  /** At the end of the row. */
  badge?: ReactNode
  /** Beside the panel's title, unless the section has a draft change. */
  panelBadge?: ReactNode
  fields: ReactNode
  /** Instead of previous and next. */
  footer?: ReactNode
}

function toStatsSummary({ content, metricChoices }: ProjectTabProps): string {
  return content.stats.length === 0
    ? CMS_PROJECT_MESSAGES.fields.statsEmpty
    : content.stats
        .map(({ label, value }) => {
          const figure = toPreviewText(value, metricChoices)
          // A source not read yet has no figure: its code is not for the row.
          return figure === value && value.startsWith('{{')
            ? label
            : `${figure} ${label}`
        })
        .join(' · ')
}

function toAiSummary({ fields, content, metricChoices }: ProjectTabProps) {
  const share = toAiShareFigures(fields.aiShare, metricChoices)
  if (share !== null) {
    return share.ratio === 0
      ? SUMMARY_COPY.noAgentShare
      : SUMMARY_COPY.agentShare(share.countText, String(share.total))
  }
  return content.aiDev === '' && content.aiProduct === ''
    ? SUMMARY_COPY.aiEmpty
    : SUMMARY_COPY.aiWritten
}

/** The square that leads the slab's row, in the project's colour. */
function SlabMark({ fields }: ProjectTabProps) {
  return (
    <Center
      className={`size-10 rounded-md border border-black/10 ${PROJECT_COLOR_CLASSES[fields.colorToken]}`}
    >
      <Text type="body" size="xsm" weight="semibold" color="inherit">
        {toSlabNumber(fields.order)}
      </Text>
    </Center>
  )
}

function toOpeningSections(
  props: ProjectTabProps,
  newStat: NewStat,
): ProjectSection[] {
  const copy = EDITOR_COPY.sections
  return [
    {
      ...copy.card,
      id: 'card',
      mark: 'Aa',
      summary: SUMMARY_COPY.card,
      fields: <CardFields {...props} />,
    },
    {
      ...copy.stats,
      id: 'stats',
      mark: '123',
      summary: toStatsSummary(props),
      fields: <StatsFields {...props} newStat={newStat} />,
    },
  ]
}

function toChapterSections(props: ProjectTabProps): ProjectSection[] {
  const copy = EDITOR_COPY.sections
  const { content } = props
  const isLearnedMissing = content.learned === ''
  return [
    {
      ...copy.problem,
      id: 'problem',
      mark: '01',
      summary: SUMMARY_COPY.problem,
      fields: <ProblemFields {...props} />,
    },
    {
      ...copy.architecture,
      id: 'architecture',
      mark: '02',
      summary: SUMMARY_COPY.stepCount(content.architecture.length),
      fields: <ArchitectureFields {...props} />,
    },
    {
      ...copy.ai,
      id: 'ai',
      mark: '03',
      summary: toAiSummary(props),
      fields: <AiFields {...props} />,
    },
    {
      ...copy.limits,
      id: 'limits',
      mark: '04',
      summary: SUMMARY_COPY.limitCount(content.limits.length),
      ...(isLearnedMissing && {
        badge: <Token color="yellow" label={EDITOR_COPY.limitsBadge} />,
        panelBadge: (
          <Token color="yellow" label={EDITOR_COPY.limitsPanelBadge} />
        ),
      }),
      fields: <LimitsFields {...props} />,
    },
  ]
}

/** The sections of the editor in the order of the boards, without Controlli. */
export function toProjectSections(
  props: ProjectTabProps,
  { newStat, address }: { newStat: NewStat; address: PageAddress },
): ProjectSection[] {
  const copy = EDITOR_COPY.sections
  return [
    ...toOpeningSections(props, newStat),
    ...toChapterSections(props),
    {
      ...copy.slab,
      id: 'slab',
      mark: <SlabMark {...props} />,
      summary: CMS_PROJECT_MESSAGES.colors[props.fields.colorToken],
      fields: <SlabFields {...props} />,
    },
    {
      ...copy.seo,
      id: 'seo',
      mark: 'G',
      summary: SUMMARY_COPY.seo,
      fields: <SeoFields {...props} address={address} />,
    },
  ]
}
