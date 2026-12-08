import { Button } from '@astryxdesign/core/Button'
import { useAnnounce } from '@astryxdesign/core/hooks'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { useEffect, useState } from 'react'

import { AI_ASSIST_MESSAGES, toModelLabel } from './ai-assist-messages'
import type {
  AiCommands,
  AiDecisionOutcome,
  AiStartOutcome,
  AiSuggestion,
} from './ai-assist-types'
import { attempt, Proposal, RejectForm, toCostLabel } from './ai-proposal-parts'

const COPY = AI_ASSIST_MESSAGES

export interface AiSuggestionViewProps {
  suggestion: AiSuggestion
  /** The text now in the field the suggestion is for. */
  currentText: string
  commands: AiCommands
  /** Puts a text into the field being edited (the editor saves it). */
  onApply: (text: string) => void
  onNotice: (notice: string) => void
}

function toStartNotice(outcome: AiStartOutcome) {
  return outcome.kind === 'refused' ? COPY.start[outcome.reason] : ''
}

function toDecisionNotice(outcome: AiDecisionOutcome) {
  return outcome.kind === 'refused' ? COPY.decision[outcome.reason] : ''
}

function toFailureText(failure: AiSuggestion['failure']) {
  return failure === undefined
    ? COPY.status.failed
    : `${COPY.status.failed} ${COPY.failures[failure.reason]}`
}

/** The decision on a proposal that is ready. */
function ReadyActions({
  suggestion,
  currentText,
  commands,
  onApply,
  onNotice,
}: AiSuggestionViewProps) {
  const [isRejecting, setIsRejecting] = useState(false)
  const isStale = currentText !== suggestion.before
  const accept = () =>
    attempt(onNotice, async () => {
      const outcome = await commands.accept(suggestion.id)
      onNotice(toDecisionNotice(outcome))
      if (outcome.kind === 'done') {
        onApply(suggestion.after)
      }
    })
  const reject = (reason: string) =>
    attempt(onNotice, async () => {
      const outcome = await commands.reject(suggestion.id, reason)
      onNotice(toDecisionNotice(outcome))
      setIsRejecting(outcome.kind === 'refused')
    })
  const regenerate = () =>
    attempt(onNotice, async () => {
      onNotice(toStartNotice(await commands.start(suggestion.mode)))
    })
  if (isRejecting) {
    return (
      <RejectForm
        onConfirm={reject}
        onKeep={() => {
          setIsRejecting(false)
        }}
      />
    )
  }
  return (
    <VStack gap={2}>
      {isStale ? (
        <Text type="supporting" color="secondary" role="status">
          {COPY.stale}
        </Text>
      ) : null}
      <HStack gap={2} wrap="wrap">
        <Button
          size="sm"
          variant="primary"
          label={COPY.accept}
          isDisabled={isStale}
          clickAction={accept}
        />
        <Button
          size="sm"
          label={COPY.reject}
          onClick={() => {
            setIsRejecting(true)
          }}
        />
        <Button size="sm" label={COPY.regenerate} clickAction={regenerate} />
      </HStack>
    </VStack>
  )
}

function AcceptedActions({
  suggestion,
  currentText,
  commands,
  onApply,
  onNotice,
}: AiSuggestionViewProps) {
  const isTouched = currentText !== suggestion.after
  return (
    <HStack gap={2} wrap="wrap" align="center">
      {suggestion.mode === 'translate' || suggestion.mode === 'alt-text' ? (
        <Text type="supporting" color="secondary">
          {COPY.reviewHint}
        </Text>
      ) : null}
      <Button
        size="sm"
        label={COPY.undo}
        isDisabled={isTouched}
        clickAction={() =>
          attempt(onNotice, async () => {
            const outcome = await commands.undo(suggestion.id)
            onNotice(toDecisionNotice(outcome))
            if (outcome.kind === 'done') {
              onApply(suggestion.before)
            }
          })
        }
      />
    </HStack>
  )
}

function RetryAction({
  onRetry,
  onNotice,
}: {
  onRetry: () => Promise<AiStartOutcome>
  onNotice: (notice: string) => void
}) {
  return (
    <Button
      size="sm"
      label={COPY.retry}
      clickAction={() =>
        attempt(onNotice, async () => {
          onNotice(toStartNotice(await onRetry()))
        })
      }
    />
  )
}

/** What the owner sees of one suggestion, by where it is. */
function SuggestionBody(props: AiSuggestionViewProps) {
  const { suggestion, commands, onNotice } = props
  switch (suggestion.status) {
    case 'running':
      return (
        <VStack gap={2}>
          {suggestion.after === '' ? null : <Text>{suggestion.after}</Text>}
          <Button
            size="sm"
            label={COPY.cancel}
            clickAction={() =>
              attempt(onNotice, async () => {
                await commands.cancel(suggestion.id)
              })
            }
          />
        </VStack>
      )
    case 'ready':
      return (
        <VStack gap={3}>
          <Proposal suggestion={suggestion} />
          <ReadyActions
            suggestion={suggestion}
            currentText={props.currentText}
            commands={commands}
            onApply={props.onApply}
            onNotice={onNotice}
          />
        </VStack>
      )
    case 'accepted':
      return (
        <VStack gap={2}>
          <Proposal suggestion={suggestion} />
          <AcceptedActions
            suggestion={suggestion}
            currentText={props.currentText}
            commands={commands}
            onApply={props.onApply}
            onNotice={onNotice}
          />
        </VStack>
      )
    case 'rejected':
      return (
        <Text type="supporting" color="secondary">
          {COPY.rejectedWith(suggestion.rejectReason ?? '')}
        </Text>
      )
    case 'failed':
      return (
        <HStack gap={2} align="center" wrap="wrap">
          <Text>{toFailureText(suggestion.failure)}</Text>
          <RetryAction
            onRetry={() => commands.retry(suggestion.id)}
            onNotice={onNotice}
          />
        </HStack>
      )
    case 'cancelled':
      return (
        <HStack gap={2} align="center" wrap="wrap">
          <Text>{COPY.status.cancelled}</Text>
          <RetryAction
            onRetry={() => commands.retry(suggestion.id)}
            onNotice={onNotice}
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
  const { suggestion } = props
  useAnnounceOutcome(suggestion)
  return (
    <VStack gap={3}>
      <HStack gap={2} align="center" wrap="wrap">
        <Token label={toModelLabel(suggestion.model)} />
        <Text type="supporting" color="secondary">
          {COPY.costLine(
            toModelLabel(suggestion.model),
            toCostLabel(suggestion.estimatedCostUsd),
          )}
        </Text>
      </HStack>
      <Text type="label">{COPY.status[suggestion.status]}</Text>
      <SuggestionBody {...props} />
    </VStack>
  )
}
