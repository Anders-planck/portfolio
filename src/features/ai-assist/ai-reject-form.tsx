import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { TextArea } from '@astryxdesign/core/TextArea'
import { useState } from 'react'

import { AI_ASSIST_MESSAGES } from './ai-assist-messages'

const COPY = AI_ASSIST_MESSAGES

/** Turning a proposal down takes a reason, which the owner may need later. */
export function RejectForm({
  onConfirm,
  onKeep,
}: {
  onConfirm: (reason: string) => Promise<void>
  onKeep: () => void
}) {
  const [reason, setReason] = useState('')
  return (
    <VStack gap={2} className="w-full">
      <TextArea
        rows={2}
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
        <Button
          size="sm"
          variant="ghost"
          label={COPY.keepProposal}
          onClick={onKeep}
        />
      </HStack>
    </VStack>
  )
}
