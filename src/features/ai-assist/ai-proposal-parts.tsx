import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import { AI_ASSIST_MESSAGES } from './ai-assist-messages'
import type { AiSuggestion } from './ai-assist-types'

const COPY = AI_ASSIST_MESSAGES

/** USD with the cents a run costs: a proposal costs fractions of one. */
const COST_FORMAT = new Intl.NumberFormat('it-IT', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 4,
})

export function toCostLabel(usd: number) {
  return COST_FORMAT.format(usd)
}

/** Runs a command; a failure of the call itself becomes a notice (DATA-03). */
export async function attempt(
  onNotice: (notice: string) => void,
  task: () => Promise<void>,
) {
  try {
    await task()
  } catch {
    onNotice(COPY.failedToRun)
  }
}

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

export function RejectForm({
  onConfirm,
  onKeep,
}: {
  onConfirm: (reason: string) => Promise<void>
  onKeep: () => void
}) {
  const [reason, setReason] = useState('')
  return (
    <VStack gap={2}>
      <TextInput
        label={COPY.reasonLabel}
        description={COPY.reasonHelp}
        value={reason}
        onChange={setReason}
      />
      <HStack gap={2}>
        <Button
          size="sm"
          variant="primary"
          label={COPY.confirmReject}
          isDisabled={reason.trim() === ''}
          clickAction={() => onConfirm(reason)}
        />
        <Button size="sm" label={COPY.keepProposal} onClick={onKeep} />
      </HStack>
    </VStack>
  )
}
