import { Button } from '@astryxdesign/core/Button'
import { useAnnounce } from '@astryxdesign/core/hooks'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useEffect, useState } from 'react'

import { AI_ASSIST_MESSAGES } from './ai-assist-messages'
import type { AiSuggestion } from './ai-assist-types'
import { Proposal } from './ai-proposal'
import { RejectForm } from './ai-reject-form'
import { toCostLabel } from './to-cost-label'
import { toModelLabel } from './to-model-label'
import {
  type AiSuggestionViewProps,
  type SuggestionHandlers,
  useSuggestionHandlers,
} from './use-suggestion-handlers'

export type { AiSuggestionViewProps }

const COPY = AI_ASSIST_MESSAGES

function toFailureText(failure: AiSuggestion['failure']) {
  return failure === undefined
    ? COPY.status.failed
    : `${COPY.status.failed} ${COPY.failures[failure.reason]}`
}

/** The decision on a proposal that is ready. */
function ReadyActions({
  isStale,
  onAccept,
  onReject,
  onRegenerate,
}: {
  /** The text changed after the proposal was made. */
  isStale: boolean
  onAccept: () => Promise<void>
  onReject: (reason: string) => Promise<void>
  onRegenerate: () => Promise<void>
}) {
  const [isRejecting, setIsRejecting] = useState(false)
  if (isRejecting) {
    return (
      <RejectForm
        onConfirm={async (reason) => {
          await onReject(reason)
          setIsRejecting(false)
        }}
        onKeep={() => {
          setIsRejecting(false)
        }}
      />
    )
  }
  return (
    <VStack gap={2}>
      {isStale ? (
        <Text type="supporting" size="xsm" color="secondary" role="status">
          {COPY.stale}
        </Text>
      ) : null}
      <HStack gap={2} wrap="wrap">
        <Button
          size="sm"
          variant="primary"
          label={COPY.accept}
          isDisabled={isStale}
          clickAction={onAccept}
        />
        <Button
          size="sm"
          className="bg-surface"
          label={COPY.reject}
          onClick={() => {
            setIsRejecting(true)
          }}
        />
        <Button
          size="sm"
          variant="ghost"
          label={COPY.regenerate}
          clickAction={onRegenerate}
        />
      </HStack>
    </VStack>
  )
}

/** A translation and an alt are still the owner's to read after they are accepted. */
function isModeNeedingReview(mode: AiSuggestion['mode']): boolean {
  return mode === 'translate' || mode === 'alt-text'
}

/** Where an accepted text is: in the field, still waiting for it, or changed since. */
type AcceptedPlace = 'applied' | 'waiting' | 'touched'

function toAcceptedPlace(
  suggestion: AiSuggestion,
  currentText: string,
): AcceptedPlace {
  if (currentText === suggestion.after) {
    return 'applied'
  }
  return currentText === suggestion.before ? 'waiting' : 'touched'
}

function AcceptedActions({
  needsReview,
  place,
  onUndo,
  onApplyAccepted,
}: {
  /** The owner still has to read the text (a translation, an alt). */
  needsReview: boolean
  place: AcceptedPlace
  onUndo: () => Promise<void>
  onApplyAccepted: () => void
}) {
  return (
    <HStack gap={2} wrap="wrap" align="center">
      {place === 'waiting' ? (
        <>
          <Text type="supporting" size="xsm" color="secondary">
            {COPY.notApplied}
          </Text>
          <Button
            size="sm"
            label={COPY.applyAccepted}
            onClick={onApplyAccepted}
          />
        </>
      ) : null}
      {needsReview ? (
        <Text type="supporting" size="xsm" color="secondary">
          {COPY.reviewHint}
        </Text>
      ) : null}
      <Button
        size="sm"
        label={COPY.undo}
        isDisabled={place !== 'applied'}
        clickAction={onUndo}
      />
    </HStack>
  )
}

/** What the owner sees of one suggestion, by where it is. */
function SuggestionBody({
  suggestion,
  currentText,
  onCancel,
  onAccept,
  onReject,
  onRegenerate,
  onUndo,
  onRetry,
  onApplyAccepted,
}: { suggestion: AiSuggestion; currentText: string } & SuggestionHandlers) {
  switch (suggestion.status) {
    case 'running':
      return (
        <VStack align="start" className="w-full gap-2.5">
          <Text weight="semibold">{COPY.status.running}</Text>
          <ProgressBar
            label={COPY.progress}
            isLabelHidden
            isIndeterminate
            className="w-full"
          />
          {suggestion.after === '' ? null : <Text>{suggestion.after}</Text>}
          <Button
            size="sm"
            className="bg-surface"
            label={COPY.cancel}
            clickAction={onCancel}
          />
        </VStack>
      )
    case 'ready':
      return (
        <VStack className="gap-2.5">
          <Proposal suggestion={suggestion} />
          <ReadyActions
            isStale={currentText !== suggestion.before}
            onAccept={onAccept}
            onReject={onReject}
            onRegenerate={onRegenerate}
          />
        </VStack>
      )
    case 'accepted':
      return (
        <VStack gap={2}>
          <Proposal suggestion={suggestion} />
          <AcceptedActions
            needsReview={isModeNeedingReview(suggestion.mode)}
            place={toAcceptedPlace(suggestion, currentText)}
            onUndo={onUndo}
            onApplyAccepted={onApplyAccepted}
          />
        </VStack>
      )
    case 'rejected':
      return (
        <Text type="supporting" size="xsm" color="secondary">
          {COPY.rejectedWith(suggestion.rejectReason ?? '')}
        </Text>
      )
    case 'failed':
      return (
        <HStack gap={2} align="center" wrap="wrap">
          <Text>{toFailureText(suggestion.failure)}</Text>
          <Button
            size="sm"
            className="bg-surface"
            label={COPY.retry}
            clickAction={onRetry}
          />
        </HStack>
      )
    case 'cancelled':
      return (
        <HStack gap={2} align="center" wrap="wrap">
          <Button
            size="sm"
            className="bg-surface"
            label={COPY.retry}
            clickAction={onRetry}
          />
        </HStack>
      )
  }
}

/**
 * A screen reader hears a proposal once, when it is complete, and a failure
 * when it happens: never the text as it is being written.
 */
function useAnnounceOutcome(suggestion: AiSuggestion) {
  const announce = useAnnounce()
  const { status, after, failure } = suggestion
  const message =
    status === 'ready'
      ? after
      : status === 'failed'
        ? toFailureText(failure)
        : ''
  useEffect(() => {
    if (message !== '') {
      announce(message, status === 'failed' ? 'assertive' : 'polite')
    }
  }, [announce, message, status])
}

/** One suggestion: its state, the text, the model and the cost. */
export function AiSuggestionView(props: AiSuggestionViewProps) {
  const { suggestion, currentText } = props
  const handlers = useSuggestionHandlers(props)
  useAnnounceOutcome(suggestion)
  const model = toModelLabel(suggestion.model)
  const cost = toCostLabel(suggestion.estimatedCostUsd)
  if (suggestion.status === 'ready') {
    return (
      <VStack className="w-full gap-2.5">
        <Text type="supporting" size="xsm" color="secondary">
          {COPY.readyLine(model, cost)}
        </Text>
        <SuggestionBody
          suggestion={suggestion}
          currentText={currentText}
          {...handlers}
        />
      </VStack>
    )
  }
  return (
    <VStack className="w-full gap-2.5">
      <SuggestionBody
        suggestion={suggestion}
        currentText={currentText}
        {...handlers}
      />
      <VStack gap={1}>
        {/* A running proposal says so above, over its progress. */}
        {suggestion.status === 'running' ? null : (
          <Text type="supporting" size="xsm" color="secondary">
            {COPY.status[suggestion.status]}
          </Text>
        )}
        <Text type="supporting" size="xsm" color="secondary">
          {COPY.costLine(model, cost)}
        </Text>
      </VStack>
    </VStack>
  )
}
