import { Skeleton } from '@astryxdesign/core/Skeleton'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import type { ReactNode } from 'react'

import { CmsList } from './cms-list'
import { CMS_UI_MESSAGES } from './cms-ui-messages'

/** Title and second line of each placeholder row, as the board draws them. */
const BAR_WIDTHS = [
  ['70%', '50%'],
  ['52%', '32%'],
  ['61%', '41%'],
] as const

/** The placeholder rows a screen shows while its data is on the way. */
export function CmsLoading() {
  return (
    <VStack role="status">
      <VisuallyHidden>{CMS_UI_MESSAGES.loading}</VisuallyHidden>
      <CmsList>
        {BAR_WIDTHS.map(([title, line], index) => (
          <HStack
            as="li"
            key={index}
            align="center"
            className="gap-3.5 min-h-14.5 px-3.5 py-2.25"
          >
            <Skeleton
              width="var(--spacing-10)"
              height="var(--spacing-10)"
              index={index}
              className="bg-muted rounded-sm"
            />
            <VStack gap={2} className="flex-1">
              <Skeleton
                width={title}
                height="calc(var(--spacing-2) + var(--spacing-0-5))"
                index={index}
              />
              <Skeleton
                width={line}
                height="var(--spacing-2)"
                index={index}
                className="bg-muted rounded-sm"
              />
            </VStack>
          </HStack>
        ))}
      </CmsList>
    </VStack>
  )
}

/**
 * A list with nothing in it. With a `description`, what to do about it;
 * with the title alone, a filter that matched nothing.
 */
export function CmsEmpty({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  const isFiltered = description === undefined && action === undefined
  return (
    <VStack
      align="center"
      className={`border-border gap-2.5 rounded-lg border px-5 text-center ${isFiltered ? 'py-5' : 'py-8'}`}
    >
      {isFiltered ? (
        <Text type="body" color="secondary">
          {title}
        </Text>
      ) : (
        <Text type="body" size="lg" weight="semibold">
          {title}
        </Text>
      )}
      {description !== undefined && (
        <Text type="body" color="secondary">
          {description}
        </Text>
      )}
      {action}
    </VStack>
  )
}
