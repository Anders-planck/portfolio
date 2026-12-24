import { Button } from '@astryxdesign/core/Button'
import { useAnnounce } from '@astryxdesign/core/hooks'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { type Ref, useEffect, useRef, useState } from 'react'

import { CmsAiBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { AI_ASSIST_MESSAGES } from './ai-assist-messages'
import type {
  AiCommands,
  AiMode,
  AiStatus,
  AiSuggestion,
} from './ai-assist-types'
import { runOrNotify, toStartNotice } from './ai-notices'
import { AiSuggestionView } from './ai-suggestion-view'
import { toCostLabel } from './to-cost-label'

const COPY = AI_ASSIST_MESSAGES

export interface AiAssistPanelProps {
  /** The requests this place offers, as buttons. */
  modes: readonly AiMode[]
  /** Undefined while it loads. */
  status: AiStatus | undefined
  /** True when the status or the suggestions could not be read. */
  hasLoadFailed: boolean
  /** The latest suggestion of this target, if any. */
  suggestion: AiSuggestion | undefined
  /** The text now in the field the assistant works on. */
  currentText: string
  commands: AiCommands
  /** Puts a text into the field being edited (the editor saves it). */
  onApply: (text: string) => void
  /** What the assistant does here, said while nothing has been asked. */
  hint?: string
  /** The line at the foot; the assistant's own where the screen has none. */
  footnote?: string
  /** Which text it is on, always said. */
  subject?: string
  /** The words of the buttons, where the screen has its own. */
  modeLabels?: Partial<Record<AiMode, string>>
}

function ModeButtons({
  modes,
  labels,
  isBusy,
  onAsk,
  firstButtonRef,
}: {
  modes: readonly AiMode[]
  labels: Partial<Record<AiMode, string>> | undefined
  isBusy: boolean
  onAsk: (mode: AiMode) => Promise<void>
  /** The button focus returns to when the place of a decision is gone. */
  firstButtonRef: Ref<HTMLButtonElement>
}) {
  return (
    <HStack gap={2} wrap="wrap" role="group" aria-label={COPY.modeGroup}>
      {modes.map((mode, position) => (
        <Button
          key={mode}
          {...(position === 0 ? { ref: firstButtonRef } : {})}
          className="bg-surface"
          icon={<CmsIcon name="assistant" />}
          label={labels?.[mode] ?? COPY.modes[mode]}
          isDisabled={isBusy}
          clickAction={() => onAsk(mode)}
        />
      ))}
    </HStack>
  )
}

/**
 * Where focus goes once a decision is taken, as where it was taken may be gone:
 * the first request, which a waiting proposal hides until it is decided.
 */
function useFocusAfterDecision(isWaiting: boolean) {
  const firstModeButton = useRef<HTMLButtonElement>(null)
  const isFocusOwed = useRef(false)
  useEffect(() => {
    if (!isWaiting && isFocusOwed.current) {
      isFocusOwed.current = false
      firstModeButton.current?.focus()
    }
  }, [isWaiting])
  const onDecided = () => {
    if (isWaiting) {
      isFocusOwed.current = true
    } else {
      firstModeButton.current?.focus()
    }
  }
  return { firstModeButton, onDecided }
}

/** The month's spending once the box has run, and whether a proposal waits. */
function toFootState(status: AiStatus, suggestion: AiSuggestion | undefined) {
  return {
    monthLine:
      suggestion &&
      COPY.monthLine(
        toCostLabel(status.spentUsd),
        toCostLabel(status.budgetUsd),
      ),
    isWaiting: suggestion?.status === 'ready',
  }
}

/**
 * The box's last lines: its rule, which a waiting proposal leaves out, and the
 * month's spending once it has run.
 */
function AssistFoot({
  footnote,
  monthLine,
  isWaiting,
}: {
  footnote: string
  monthLine: string | undefined
  isWaiting: boolean
}) {
  const rule = isWaiting ? undefined : footnote
  return (
    <VStack gap={1}>
      {[rule, monthLine].map((line) =>
        line === undefined ? null : (
          <Text key={line} type="supporting" size="xsm" color="secondary">
            {line}
          </Text>
        ),
      )}
    </VStack>
  )
}

/**
 * The AI assistant of one field or image (ticket 14, mockup `AiAssist`): the
 * requests it offers, or, while a proposal waits, the line that it is ready
 * (model and cost), the proposal, why, and the owner's decision, then the
 * month's budget. It only proposes; accepting puts the text in the draft
 * the owner is editing, and publishing stays the owner's.
 */
export function AiAssistPanel({
  modes,
  status,
  hasLoadFailed,
  suggestion,
  currentText,
  commands,
  onApply,
  hint,
  footnote = COPY.footnote,
  subject,
  modeLabels,
}: AiAssistPanelProps) {
  const [notice, setNotice] = useState('')
  const announce = useAnnounce()
  /** While a proposal waits for the owner, the box holds only it (the boards). */
  const isWaiting = suggestion?.status === 'ready'
  const { firstModeButton, onDecided } = useFocusAfterDecision(isWaiting)
  /** Shown, and said aloud every time: a repeated refusal is a new answer. */
  const notify = (text: string) => {
    setNotice(text)
    if (text !== '') {
      announce(text, 'assertive')
    }
  }
  if (hasLoadFailed) {
    return <CmsNotice tone="err">{COPY.loadFailed}</CmsNotice>
  }
  if (status === undefined) {
    return <Text role="status">{COPY.loading}</Text>
  }
  if (!status.isConfigured) {
    return <CmsNotice tone="info">{COPY.notConfigured}</CmsNotice>
  }
  const ask = (mode: AiMode) =>
    runOrNotify(notify, async () => {
      notify(toStartNotice(await commands.start(mode)))
    })
  return (
    <CmsAiBox>
      {subject === undefined ? null : (
        <Text as="p" type="supporting" size="xsm" weight="semibold">
          {subject}
        </Text>
      )}
      {suggestion === undefined ? (
        hint === undefined ? null : (
          <Text as="p" type="supporting" size="xsm" color="secondary">
            {hint}
          </Text>
        )
      ) : (
        <AiSuggestionView
          suggestion={suggestion}
          currentText={currentText}
          commands={commands}
          onApply={onApply}
          onNotice={notify}
          onDecided={onDecided}
        />
      )}
      {isWaiting ? null : (
        <ModeButtons
          modes={modes}
          labels={modeLabels}
          isBusy={suggestion?.status === 'running'}
          onAsk={ask}
          firstButtonRef={firstModeButton}
        />
      )}
      {notice === '' ? null : <Text color="secondary">{notice}</Text>}
      <AssistFoot footnote={footnote} {...toFootState(status, suggestion)} />
    </CmsAiBox>
  )
}
