import { Button } from '@astryxdesign/core/Button'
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
      onClose={onClose}
      footer={
        <>
          {previous !== undefined && (
            <Button
              className="h-11"
              {...(hasPreviousIcon && { icon: <CmsIcon name="previous" /> })}
              label={previous.name}
              onClick={previous.open}
            />
          )}
          {next !== undefined && (
            <Button
              size="lg"
              variant="primary"
              className="flex-1"
              endContent={<CmsIcon name="chevron" />}
              label={next.name}
              onClick={next.open}
            />
          )}
          {last}
        </>
      }
    >
      {children}
    </CmsPanel>
  )
}
