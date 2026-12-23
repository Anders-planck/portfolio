import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import type { ReactNode } from 'react'

import { CmsIcon } from './cms/cms-icon'
import { CmsPanel } from './cms/cms-panel'

/** A neighbour of the section in the panel. */
export interface PanelStep {
  name: string
  open: () => void
}

/** A panel with the sections before and after at its foot. */
export function StepPanel({
  itemKey,
  title,
  description,
  badge,
  previous,
  next,
  last,
  hasPreviousIcon = false,
  onClose,
  children,
}: {
  itemKey: string
  title: string
  description: string
  /** Beside the title: the state of what the panel edits. */
  badge?: ReactNode
  previous: PanelStep | undefined
  next: PanelStep | undefined
  /** In the next button's place, after the last section. */
  last?: ReactNode
  hasPreviousIcon?: boolean
  onClose: () => void
  children: ReactNode
}) {
  return (
    <CmsPanel
      isOpen
      itemKey={itemKey}
      title={title}
      description={description}
      {...(badge !== undefined && { badge })}
      onClose={onClose}
      footer={
        // Two lines where the two names do not fit on one, never a cut one.
        <HStack gap={2} wrap="wrap" className="w-full">
          {previous !== undefined && (
            <Button
              className="h-11 min-w-fit"
              {...(hasPreviousIcon && { icon: <CmsIcon name="previous" /> })}
              label={previous.name}
              onClick={previous.open}
            />
          )}
          {next !== undefined && (
            <Button
              size="lg"
              variant="primary"
              className="min-w-fit flex-1"
              endContent={<CmsIcon name="chevron" />}
              label={next.name}
              onClick={next.open}
            />
          )}
          {last}
        </HStack>
      }
    >
      {children}
    </CmsPanel>
  )
}
