import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { useIsPhoneCms } from './use-cms-viewport'

/**
 * The top of every CMS screen: its name, one line about it and its actions.
 * On phones the actions take the whole row and grow to share it.
 */
export function CmsPageHeader({
  title,
  badge,
  description,
  actions,
}: {
  title: string
  /** Beside the title: the document's state, e.g. a `Token`. */
  badge?: ReactNode
  /** One line, or elements: a back link and the save state. */
  description?: ReactNode
  actions?: ReactNode
}) {
  const isPhone = useIsPhoneCms()
  return (
    <HStack as="header" gap={3} align="start" wrap="wrap">
      <VStack className="min-w-0 grow basis-65">
        <HStack className="gap-2.5" align="center" wrap="wrap">
          {/* A title with no spaces still wraps (C-D15). */}
          <Heading level={1} className="wrap-anywhere">
            {title}
          </Heading>
          {badge}
        </HStack>
        {description !== undefined && (
          <Text
            type="body"
            size="sm"
            color="secondary"
            as={typeof description === 'string' ? 'p' : 'div'}
            className="mt-1 max-w-(--cms-prose-width)"
          >
            {description}
          </Text>
        )}
      </VStack>
      {actions !== undefined && (
        <HStack
          gap={2}
          align="center"
          wrap="wrap"
          className={isPhone ? 'w-full *:flex-1' : ''}
        >
          {actions}
        </HStack>
      )}
    </HStack>
  )
}
