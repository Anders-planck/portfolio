import { Button } from '@astryxdesign/core/Button'
import { useAnnounce } from '@astryxdesign/core/hooks'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { useEffect, useState } from 'react'

import { AI_ASSIST_MESSAGES, toModelLabel } from './ai-assist-messages'
import type { AiCommands, AiSuggestion } from './ai-assist-types'
import { runOrNotify, toDecisionNotice, toStartNotice } from './ai-notices'
import { Proposal } from './ai-proposal'
import { RejectForm } from './ai-reject-form'
import { toCostLabel } from './to-cost-label'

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

/** What the owner can do with a suggestion; each one says how it went. */
interface SuggestionHandlers {
  onCancel: () => Promise<void>
  onAccept: () => Promise<void>
  onReject: (reason: string) => Promise<void>
  onRegenerate: () => Promise<void>
  onUndo: () => Promise<void>
  onRetry: () => Promise<void>
}

function useSuggestionHandlers({
  suggestion,
  commands,
  onApply,
  onNotice,
}: AiSuggestionViewProps): SuggestionHandlers {
  const { id } = suggestion
  return {
    onCancel: () =>
      runOrNotify(onNotice, async () => {
        await commands.cancel(id)
      }),
    onAccept: () =>
      runOrNotify(onNotice, async () => {
        const outcome = await commands.accept(id)
        onNotice(toDecisionNotice(outcome))
        if (outcome.kind === 'done') {
          onApply(suggestion.after)
        }
      }),
    onReject: (reason) =>
      runOrNotify(onNotice, async () => {
        onNotice(toDecisionNotice(await commands.reject(id, reason)))
      }),
    onRegenerate: () =>
      runOrNotify(onNotice, async () => {
        onNotice(toStartNotice(await commands.start(suggestion.mode)))
      }),
    onUndo: () =>
      runOrNotify(onNotice, async () => {
        const outcome = await commands.undo(id)
        onNotice(toDecisionNotice(outcome))
        if (outcome.kind === 'done') {
          onApply(suggestion.before)
        }
      }),
    onRetry: () =>
      runOrNotify(onNotice, async () => {
        onNotice(toStartNotice(await commands.retry(id)))
      }),
  }
}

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
          clickAction={onAccept}
        />
        <Button
          size="sm"
          label={COPY.reject}
          onClick={() => {
            setIsRejecting(true)
          }}
        />
        <Button size="sm" label={COPY.regenerate} clickAction={onRegenerate} />
      </HStack>
    </VStack>
  )
}

function AcceptedActions({
  needsReview,
  isTouched,
  onUndo,
}: {
  /** The owner still has to read the text (a translation, an alt). */
  needsReview: boolean
  /** The owner changed the text since it was accepted. */
  isTouched: boolean
  onUndo: () => Promise<void>
}) {
  return (
    <HStack gap={2} wrap="wrap" align="center">
      {needsReview ? (
        <Text type="supporting" color="secondary">
          {COPY.reviewHint}
        </Text>
      ) : null}
      <Button
        size="sm"
        label={COPY.undo}
        isDisabled={isTouched}
        clickAction={onUndo}
      />
    </HStack>
  )
}

function RetryAction({ onRetry }: { onRetry: () => Promise<void> }) {
  return <Button size="sm" label={COPY.retry} clickAction={onRetry} />
}

/** What the owner sees of one suggestion, by where it is. */
function SuggestionBody({
  suggestion,
  currentText,
  handlers,
}: {
  suggestion: AiSuggestion
  currentText: string
  handlers: SuggestionHandlers
}) {
  switch (suggestion.status) {
    case 'running':
      return (
        <VStack gap={2}>
          {suggestion.after === '' ? null : <Text>{suggestion.after}</Text>}
          <Button
            size="sm"
            label={COPY.cancel}
            clickAction={handlers.onCancel}
          />
        </VStack>
      )
    case 'ready':
      return (
        <VStack gap={3}>
          <Proposal suggestion={suggestion} />
          <ReadyActions
            isStale={currentText !== suggestion.before}
            onAccept={handlers.onAccept}
            onReject={handlers.onReject}
            onRegenerate={handlers.onRegenerate}
          />
        </VStack>
      )
    case 'accepted':
      return (
        <VStack gap={2}>
          <Proposal suggestion={suggestion} />
          <AcceptedActions
            needsReview={
              suggestion.mode === 'translate' || suggestion.mode === 'alt-text'
            }
            isTouched={currentText !== suggestion.after}
            onUndo={handlers.onUndo}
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
          <RetryAction onRetry={handlers.onRetry} />
        </HStack>
      )
    case 'cancelled':
      return (
        <HStack gap={2} align="center" wrap="wrap">
          <Text>{COPY.status.cancelled}</Text>
          <RetryAction onRetry={handlers.onRetry} />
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
      <SuggestionBody
        suggestion={suggestion}
        currentText={currentText}
        handlers={handlers}
      />
    </VStack>
  )
}
