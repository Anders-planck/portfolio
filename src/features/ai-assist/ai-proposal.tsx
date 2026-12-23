import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { AI_ASSIST_MESSAGES } from './ai-assist-messages'
import type { AiSuggestion } from './ai-assist-types'

const COPY = AI_ASSIST_MESSAGES

/** The old text struck through and the new one, then why (the board). */
export function Proposal({ suggestion }: { suggestion: AiSuggestion }) {
  return (
    <VStack className="gap-2.5">
      {/* A translation's current text is the field right above (board Traduzioni). */}
      {suggestion.mode === 'translate' ? null : (
        <VStack gap={1}>
          <Text type="supporting" size="xsm" color="secondary">
            {COPY.steps.before}
          </Text>
          <Text type="supporting" size="xsm" color="secondary" hasStrikethrough>
            {suggestion.before === '' ? COPY.noBefore : suggestion.before}
          </Text>
        </VStack>
      )}
      <Text type="supporting" size="xsm" color="secondary">
        {COPY.steps.after}
      </Text>
      <VStack className="bg-surface rounded-md px-3 py-2.5">
        <Text className="leading-normal">{suggestion.after}</Text>
      </VStack>
      {suggestion.rationale === '' ? null : (
        <Text type="supporting" size="xsm" color="secondary">
          <Text type="supporting" size="xsm" weight="semibold" color="primary">
            {`${COPY.steps.why}.`}
          </Text>
          {` ${suggestion.rationale}`}
        </Text>
      )}
    </VStack>
  )
}
