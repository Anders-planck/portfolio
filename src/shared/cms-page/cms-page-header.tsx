import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

/**
 * The head of a CMS editor (mockup `.head`): the title and what the screen
 * does on the left, the save state and Pubblica on the right.
 */
export function CmsPageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <HStack gap={4} align="end" justify="between" wrap="wrap">
      <VStack gap={1} className="max-w-176">
        <Heading level={1} weight="bold">
          {title}
        </Heading>
        <Text color="secondary" as="p">
          {description}
        </Text>
      </VStack>
      {actions}
    </HStack>
  )
}
