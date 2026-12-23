import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import type { ReactNode } from 'react'

/** One card of a CMS editor: a level-2 title and its controls (mockup `.card`). */
export function CmsCard({
  title,
  action,
  children,
}: {
  title: string
  /** A small control on the title's row, no taller than the title. */
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <Card>
      <VStack gap={3}>
        <HStack gap={2} align="center" justify="between">
          <Heading level={2} weight="bold">
            {title}
          </Heading>
          {action}
        </HStack>
        {children}
      </VStack>
    </Card>
  )
}
