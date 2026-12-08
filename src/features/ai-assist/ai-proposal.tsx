import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { AI_ASSIST_MESSAGES } from './ai-assist-messages'
import type { AiSuggestion } from './ai-assist-types'

const COPY = AI_ASSIST_MESSAGES

/** The old text struck through and the new one, then why (the mockup). */
export function Proposal({ suggestion }: { suggestion: AiSuggestion }) {
  return (
    <VStack gap={2}>
      <Text type="label" color="secondary">
        {COPY.steps.before}
      </Text>
      <Text hasStrikethrough color="secondary">
        {suggestion.before === '' ? COPY.noBefore : suggestion.before}
      </Text>
      <Text type="label" color="secondary">
        {COPY.steps.after}
      </Text>
      <Text>{suggestion.after}</Text>
      {suggestion.rationale === '' ? null : (
        <Text type="supporting" color="secondary">
          {`${COPY.steps.why}: ${suggestion.rationale}`}
        </Text>
      )}
    </VStack>
  )
}
