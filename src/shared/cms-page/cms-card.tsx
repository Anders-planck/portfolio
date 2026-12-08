import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import type { ReactNode } from 'react'

/** One card of a CMS editor: a level-2 title and its controls (mockup `.card`). */
export function CmsCard({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2} weight="bold">
          {title}
        </Heading>
        {children}
      </VStack>
    </Card>
  )
}
