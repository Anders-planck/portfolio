import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { HStack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { ReactNode } from 'react'

import { CmsIcon } from './cms-icon'
import { CmsList, CmsRow } from './cms-list'
import { CmsPanel } from './cms-panel'
import { CMS_UI_MESSAGES } from './cms-ui-messages'

export interface CmsSection {
  id: string
  /**
   * What leads the row: two or three characters for the grey square (`Aa`,
   * `01`), or an element of the screen's own (a slab's square, a `CmsToneIcon`).
   */
  mark: ReactNode
  title: string
  /** What the row says the section holds. */
  summary: string
  /** What the panel says under its title. */
  description: string
  hasDraftChange?: boolean
  badge?: ReactNode
  fields: ReactNode
}

/**
 * An editor split into sections: one row each, and the panel shows the open
 * section's fields, with the previous and next one at its foot.
 */
export function CmsSections({
  label,
  sections,
  openId,
  onOpenChange,
}: {
  label: string
  sections: readonly CmsSection[]
  openId: string | null
  onOpenChange: (openId: string | null) => void
}) {
  const position = sections.findIndex(({ id }) => id === openId)
  const open = sections[position]
  const toNeighbour = (step: number) =>
    sections[(position + step + sections.length) % sections.length]

  return (
    <>
      <CmsList label={label}>
        {sections.map((section) => (
          <CmsRow
            key={section.id}
            lead={<SectionMark mark={section.mark} />}
            title={<SectionTitle {...section} />}
            description={section.summary}
            end={section.badge}
            isSelected={section.id === openId}
            onClick={() => {
              onOpenChange(section.id)
            }}
          />
        ))}
      </CmsList>
      {open !== undefined && (
        <CmsPanel
          isOpen
          title={open.title}
          description={open.description}
          badge={
            open.hasDraftChange === true ? (
              <Token color="blue" label={CMS_UI_MESSAGES.sectionChanged} />
            ) : (
              open.badge
            )
          }
          onClose={() => {
            onOpenChange(null)
          }}
          footer={
            sections.length > 1 && (
              <SectionSteps
                previous={toNeighbour(-1)}
                next={toNeighbour(1)}
                onOpenChange={onOpenChange}
              />
            )
          }
        >
          {open.fields}
        </CmsPanel>
      )}
    </>
  )
}

function SectionMark({ mark }: { mark: ReactNode }) {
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

function SectionTitle({ title, hasDraftChange }: CmsSection) {
  return (
    // As the board sets it, in the title's own line: a space, then the dot
    // raised 1px. A flex gap is a different width than the space.
    <>
      {title}
      {hasDraftChange === true && (
        <>
          {' '}
          <StatusDot
            variant="warning"
            label={CMS_UI_MESSAGES.changed}
            className="inline-block -translate-y-px bg-(--cms-changed-color) align-baseline"
          />
        </>
      )}
    </>
  )
}

function SectionSteps({
  previous,
  next,
  onOpenChange,
}: {
  previous: CmsSection | undefined
  next: CmsSection | undefined
  onOpenChange: (openId: string) => void
}) {
  return (
    <>
      {previous !== undefined && (
        <Button
          // Not `lg`: its leading icon sits in a 20px box, the board's is 16.
          className="h-11"
          icon={<CmsIcon name="previous" />}
          label={previous.title}
          onClick={() => {
            onOpenChange(previous.id)
          }}
        />
      )}
      {next !== undefined && (
        <Button
          size="lg"
          variant="primary"
          className="flex-1"
          endContent={<CmsIcon name="chevron" />}
          label={next.title}
          onClick={() => {
            onOpenChange(next.id)
          }}
        />
      )}
    </>
  )
}
