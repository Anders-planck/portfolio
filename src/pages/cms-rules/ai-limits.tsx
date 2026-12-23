import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Heading, Text } from '@astryxdesign/core/Text'

import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon, type CmsIconName } from '../../shared/ui/cms/cms-icon'
import { RULES_MESSAGES } from './rules-messages'

const { ai: AI_COPY } = RULES_MESSAGES

/** What the AI assistant may and may not do: plain text, not settings. */
export function AiLimits() {
  return (
    <CmsBox>
      <VStack className="w-full gap-3">
        <LimitList
          title={AI_COPY.canTitle}
          entries={AI_COPY.can}
          icon="check"
          iconClass="text-(--color-success)"
        />
        <LimitList
          title={AI_COPY.cannotTitle}
          entries={AI_COPY.cannot}
          icon="close"
          iconClass="text-(--color-error)"
          className="mt-1.5"
        />
      </VStack>
    </CmsBox>
  )
}

function LimitList({
  title,
  entries,
  icon,
  iconClass,
  className = '',
}: {
  title: string
  entries: readonly string[]
  icon: CmsIconName
  iconClass: string
  className?: string
}) {
  return (
    <VStack className={`gap-3 ${className}`}>
      <Heading level={3} accessibilityLevel={2}>
        {title}
      </Heading>
      <VStack as="ul" aria-label={title} className="m-0 list-none gap-3 p-0">
        {entries.map((entry) => (
          <HStack as="li" key={entry} align="center" className="gap-2.5">
            <HStack className={iconClass}>
              <CmsIcon name={icon} size="md" />
            </HStack>
            <Text weight="medium">{entry}</Text>
          </HStack>
        ))}
      </VStack>
    </VStack>
  )
}
