import { Button } from '@astryxdesign/core/Button'
import type { ReactNode } from 'react'

import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'

/** A neighbour chapter of the one in the panel. */
export interface ChapterStep {
  name: string
  open: () => void
}

/** The open chapter's panel, with the chapters before and after at its foot. */
export function ChapterPanel({
  chapterKey,
  title,
  description,
  previous,
  next,
  onClose,
  children,
}: {
  chapterKey: string
  title: string
  description: string
  previous: ChapterStep | undefined
  next: ChapterStep | undefined
  onClose: () => void
  children: ReactNode
}) {
  return (
    <CmsPanel
      isOpen
      itemKey={chapterKey}
      title={title}
      description={description}
      onClose={onClose}
      footer={
        (previous !== undefined || next !== undefined) && (
          <>
            {previous !== undefined && (
              <Button
                className="h-11"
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
          </>
        )
      }
    >
      {children}
    </CmsPanel>
  )
}
