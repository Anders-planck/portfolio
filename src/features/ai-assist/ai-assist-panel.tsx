import { Button } from '@astryxdesign/core/Button'
import { useAnnounce } from '@astryxdesign/core/hooks'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { type Ref, useRef, useState } from 'react'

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
  /** Which text it is on, always said. */
  subject?: string
  /** The words of the buttons, where the screen has its own. */
  modeLabels?: Partial<Record<AiMode, string>>
  /** Nothing is drawn until something has been asked. */
  isQuiet?: boolean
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
  hint,
  subject,
  modeLabels,
  isQuiet = false,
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
  if (isQuiet && suggestion === undefined) {
    return null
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
          onDecided={() => {
            firstModeButton.current?.focus()
          }}
        />
      )}
      <ModeButtons
        modes={modes}
        labels={modeLabels}
        isBusy={suggestion?.status === 'running'}
        onAsk={ask}
        firstButtonRef={firstModeButton}
      />
      {notice === '' ? null : <Text color="secondary">{notice}</Text>}
      <VStack gap={1}>
        <Text type="supporting" size="xsm" color="secondary">
          {COPY.footnote}
        </Text>
        {suggestion === undefined ? null : (
          <Text type="supporting" size="xsm" color="secondary">
            {COPY.monthLine(
              toCostLabel(status.spentUsd),
              toCostLabel(status.budgetUsd),
            )}
          </Text>
        )}
      </VStack>
    </CmsAiBox>
  )
}
