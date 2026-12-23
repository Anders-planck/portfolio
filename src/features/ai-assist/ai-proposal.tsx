import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { AI_ASSIST_MESSAGES } from './ai-assist-messages'
import type { AiSuggestion } from './ai-assist-types'

const COPY = AI_ASSIST_MESSAGES

/** The old text struck through and the new one, then why (the board). */
export function Proposal({ suggestion }: { suggestion: AiSuggestion }) {
  return (
    <VStack className="gap-2.5">
      <VStack gap={1}>
        <Text type="supporting" color="secondary">
          {COPY.steps.before}
        </Text>
        <Text type="supporting" color="secondary" hasStrikethrough>
          {suggestion.before === '' ? COPY.noBefore : suggestion.before}
        </Text>
      </VStack>
      <Text type="supporting" color="secondary">
        {COPY.steps.after}
      </Text>
      <VStack className="bg-surface rounded-md px-3 py-2.5">
        <Text>{suggestion.after}</Text>
      </VStack>
      {suggestion.rationale === '' ? null : (
        <Text type="supporting" color="secondary">
          <Text type="supporting" weight="semibold">
            {`${COPY.steps.why}.`}
          </Text>{' '}
          {suggestion.rationale}
        </Text>
      )}
    </VStack>
  )
}
