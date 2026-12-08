import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { useAnnounce } from '@astryxdesign/core/hooks'
import { Section } from '@astryxdesign/core/Section'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { type Ref, useRef, useState } from 'react'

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
}

function ModeButtons({
  modes,
  isBusy,
  onAsk,
  firstButtonRef,
}: {
  modes: readonly AiMode[]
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
          size="sm"
          label={COPY.modes[mode]}
          isDisabled={isBusy}
          clickAction={() => onAsk(mode)}
        />
      ))}
    </HStack>
  )
}

/**
 * The AI assistant of one field or image (ticket 14, mockup `AiAssist`): the
 * requests it offers, the proposal with the old text and the new one, and the
 * owner's decision. It only proposes; accepting puts the text in the draft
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
}: AiAssistPanelProps) {
  const [notice, setNotice] = useState('')
  const announce = useAnnounce()
  const firstModeButton = useRef<HTMLButtonElement>(null)
  /** Shown, and said aloud every time: a repeated refusal is a new answer. */
  const notify = (text: string) => {
    setNotice(text)
    if (text !== '') {
      announce(text, 'assertive')
    }
  }
  if (hasLoadFailed) {
    return <Banner status="error" title={COPY.loadFailed} />
  }
  if (status === undefined) {
    return <Text role="status">{COPY.loading}</Text>
  }
  if (!status.isConfigured) {
    return <Banner status="info" title={COPY.notConfigured} />
  }
  const ask = (mode: AiMode) =>
    runOrNotify(notify, async () => {
      notify(toStartNotice(await commands.start(mode)))
    })
  return (
    <Section variant="muted">
      <VStack gap={3}>
        <HStack gap={2} align="center" wrap="wrap">
          <Text weight="semibold">{COPY.title}</Text>
          <Token label={COPY.badge} />
        </HStack>
        <ModeButtons
          modes={modes}
          isBusy={suggestion?.status === 'running'}
          onAsk={ask}
          firstButtonRef={firstModeButton}
        />
        {suggestion === undefined ? null : (
          <AiSuggestionView
            suggestion={suggestion}
            currentText={currentText}
            commands={commands}
            onApply={onApply}
            onNotice={notify}
            onDecided={() => {
              firstModeButton.current?.focus()
            }}
          />
        )}
        {notice === '' ? null : <Text color="secondary">{notice}</Text>}
        <Text type="supporting" color="secondary">
          {COPY.footnote}
        </Text>
        <Text type="supporting" color="secondary">
          {COPY.monthLine(
            toCostLabel(status.spentUsd),
            toCostLabel(status.budgetUsd),
          )}
        </Text>
      </VStack>
    </Section>
  )
}
