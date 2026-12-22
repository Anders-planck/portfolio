import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import type { ReactNode } from 'react'

import { CmsList } from './cms-list'
import { CMS_UI_MESSAGES } from './cms-ui-messages'

/** The placeholder rows a screen shows while its data is on the way. */
export function CmsLoading() {
  return (
    <VStack role="status">
      <VisuallyHidden>{CMS_UI_MESSAGES.loading}</VisuallyHidden>
      <CmsList>
        {[0, 1, 2].map((index) => (
          <HStack
            as="li"
            key={index}
            align="center"
            className="gap-3.5 min-h-14.5 px-3.5 py-2.25"
          >
            <Skeleton width="2.5rem" height="2.5rem" index={index} />
            <VStack gap={2} className="flex-1">
              <Skeleton width="60%" height="0.625rem" index={index} />
              <Skeleton width="40%" height="0.5rem" index={index} />
            </VStack>
          </HStack>
        ))}
      </CmsList>
    </VStack>
  )
}

/** A list with nothing in it, with what to do about it. */
export function CmsEmpty({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <Card>
      <EmptyState
        isCompact
        title={title}
        {...(description === undefined ? {} : { description })}
        {...(action === undefined ? {} : { actions: action })}
      />
    </Card>
  )
}
