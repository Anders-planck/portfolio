import { Button } from '@astryxdesign/core/Button'
import { useAnnounce } from '@astryxdesign/core/hooks'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { useEffect, useState } from 'react'

import { AI_ASSIST_MESSAGES } from './ai-assist-messages'
import type { AiCommands, AiSuggestion } from './ai-assist-types'
import { runOrNotify, toDecisionNotice, toStartNotice } from './ai-notices'
import { Proposal } from './ai-proposal'
import { RejectForm } from './ai-reject-form'
import { toCostLabel } from './to-cost-label'
import { toModelLabel } from './to-model-label'

const COPY = AI_ASSIST_MESSAGES

export interface AiSuggestionViewProps {
  suggestion: AiSuggestion
  /** The text now in the field the suggestion is for. */
  currentText: string
  commands: AiCommands
  /** Puts a text into the field being edited (the editor saves it). */
  onApply: (text: string) => void
  onNotice: (notice: string) => void
  /** A decision was taken or refused: where it was made may be gone, so focus moves on. */
  onDecided: () => void
}

/** What the owner can do with a suggestion; each one says how it went. */
interface SuggestionHandlers {
  onCancel: () => Promise<void>
  onAccept: () => Promise<void>
  onReject: (reason: string) => Promise<void>
  onRegenerate: () => Promise<void>
  onUndo: () => Promise<void>
  onRetry: () => Promise<void>
  /** Puts the accepted text in the field, for a tab that was closed before it was. */
  onApplyAccepted: () => void
}

function useSuggestionHandlers({
  suggestion,
  commands,
  onApply,
  onNotice,
  onDecided,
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
        onDecided()
      }),
    onReject: (reason) =>
      runOrNotify(onNotice, async () => {
        onNotice(toDecisionNotice(await commands.reject(id, reason)))
        onDecided()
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
        onDecided()
      }),
    onRetry: () =>
      runOrNotify(onNotice, async () => {
        onNotice(toStartNotice(await commands.retry(id)))
      }),
    onApplyAccepted: () => {
      onApply(suggestion.after)
    },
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
          <Text type="supporting" color="secondary">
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
        <Text type="supporting" color="secondary">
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
        <VStack gap={2}>
          {suggestion.after === '' ? null : <Text>{suggestion.after}</Text>}
          <Button size="sm" label={COPY.cancel} clickAction={onCancel} />
        </VStack>
      )
    case 'ready':
      return (
        <VStack gap={3}>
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
        <Text type="supporting" color="secondary">
          {COPY.rejectedWith(suggestion.rejectReason ?? '')}
        </Text>
      )
    case 'failed':
      return (
        <HStack gap={2} align="center" wrap="wrap">
          <Text>{toFailureText(suggestion.failure)}</Text>
          <Button size="sm" label={COPY.retry} clickAction={onRetry} />
        </HStack>
      )
    case 'cancelled':
      return (
        <HStack gap={2} align="center" wrap="wrap">
          <Text>{COPY.status.cancelled}</Text>
          <Button size="sm" label={COPY.retry} clickAction={onRetry} />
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
        {...handlers}
      />
    </VStack>
  )
}
