import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { type ReactNode, useState } from 'react'

import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { toFieldLabel } from '../../shared/i18n/to-field-label'
import {
  type FieldSaveState,
  toReviewState,
  toSaveMessage,
  toSaveState,
} from './field-save-state'
import { SourceText, TargetText } from './field-texts'
import { STATE_LOOKS } from './to-translation-cell'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationLocale,
  TranslationReviewOutcome,
  TranslationRow,
  TranslationSaveOutcome,
} from './translations-types'
import { useFieldDraft, useSaveOnLeave } from './use-field-draft'

const { editor: EDITOR_COPY, states: STATE_COPY } = TRANSLATIONS_MESSAGES

const BODY_FIELD = 'body'
/** A body is long Markdown; every other field is a line or a short paragraph. */
const BODY_ROWS = 10
const SHORT_FIELD_ROWS = 3

function toRowCount(field: string) {
  return field === BODY_FIELD ? BODY_ROWS : SHORT_FIELD_ROWS
}

/** What a place beside a field gets to show the AI assistant for that field. */
export interface FieldAssistantProps {
  field: string
  /** The text now in the locale's field, as typed. */
  currentText: string
  /** Puts a text in the field and saves it. */
  onApply: (text: string) => void
  /** A reviewed text nobody is on asks for nothing (board Traduzioni). */
  isQuiet: boolean
}

export interface TranslationFieldRowProps {
  /** The assistant of the field, put under it; absent where there is none. */
  renderAssistant?: (props: FieldAssistantProps) => ReactNode
  row: TranslationRow
  locale: TranslationLocale
  onSaveText: (field: string, text: string) => Promise<TranslationSaveOutcome>
  onMarkReviewed: (field: string) => Promise<TranslationReviewOutcome>
}

/** A reviewed text asks the assistant nothing until the owner is in it. */
function useQuietUntilEntered(isReviewed: boolean) {
  const [wasEntered, setWasEntered] = useState(false)
  return {
    isQuiet: isReviewed && !wasEntered,
    enter: () => {
      setWasEntered(true)
    },
  }
}

function FieldActions({
  label,
  canReview,
  onMarkReviewed,
  onCopySource,
}: {
  label: string
  canReview: boolean
  onMarkReviewed: () => Promise<void>
  onCopySource: () => void
}) {
  return (
    <HStack gap={2} align="center" wrap="wrap">
      <Button
        size="sm"
        label={EDITOR_COPY.markReviewed}
        aria-label={EDITOR_COPY.markReviewedFor(label)}
        isDisabled={!canReview}
        // The board fades it a little more than the theme does.
        className="aria-disabled:opacity-45! disabled:opacity-45!"
        clickAction={onMarkReviewed}
      />
      <Button
        size="sm"
        variant="ghost"
        label={EDITOR_COPY.copySource}
        aria-label={EDITOR_COPY.copySourceFor(label)}
        onClick={onCopySource}
      />
    </HStack>
  )
}

/**
 * One field: the Italian, read only, over the locale's text. The text saves
 * when the owner leaves the field, and only that field is written. "Copia l'originale" is for what is not translated (a name, a
 * technical word); "Segna come rivista" says the owner read it against the
 * Italian as it is now.
 */
export function TranslationFieldRow({
  row,
  locale,
  onSaveText,
  onMarkReviewed,
  renderAssistant,
}: TranslationFieldRowProps) {
  const { draft, isHeld, type, send, unsent } = useFieldDraft(row.text)
  const [saveState, setSaveState] = useState<FieldSaveState>({ kind: 'idle' })
  const takeRefusal = useBackendRefusal()
  const label = toFieldLabel(row.field)
  const assistant = useQuietUntilEntered(row.state === 'reviewed')

  /** Saves the text if it changed; false when it could not be saved. */
  const save = async (text: string) => {
    send(text)
    if (text === row.text) {
      return true
    }
    try {
      const outcome = await onSaveText(row.field, text)
      setSaveState(toSaveState(outcome))
      return outcome.kind === 'saved'
    } catch (error: unknown) {
      if (!takeRefusal(error)) {
        setSaveState({ kind: 'failed' })
      }
      return false
    }
  }

  useSaveOnLeave(unsent, save)

  const markReviewed = async () => {
    // What the owner typed last is what is reviewed.
    if (!(await save(draft))) {
      return
    }
    try {
      setSaveState(toReviewState(await onMarkReviewed(row.field)))
    } catch (error: unknown) {
      if (!takeRefusal(error)) {
        setSaveState({ kind: 'failed' })
      }
    }
  }

  return (
    <VStack
      as="section"
      aria-label={label}
      className="border-border gap-2 border-b pb-4"
      onFocus={assistant.enter}
    >
      <HStack justify="between" align="center" gap={2}>
        <Text type="label" size="sm" weight="semibold">
          {label}
        </Text>
        <Token
          label={STATE_COPY[row.state]}
          color={STATE_LOOKS[row.state].color}
        />
      </HStack>
      <SourceText text={row.source} />
      <TargetText
        locale={locale}
        field={label}
        draft={draft}
        rows={toRowCount(row.field)}
        onType={type}
        // A held text is not saved over the newer one by just leaving it.
        onLeave={() => {
          if (!isHeld) {
            void save(draft)
          }
        }}
      />
      <Text
        type="supporting"
        role="status"
        color="secondary"
        className="empty:sr-only"
      >
        {isHeld ? EDITOR_COPY.stale : toSaveMessage(saveState)}
      </Text>
      {renderAssistant?.({
        field: row.field,
        currentText: draft,
        isQuiet: assistant.isQuiet,
        onApply: (text) => {
          type(text)
          void save(text)
        },
      })}
      <FieldActions
        label={label}
        canReview={row.state !== 'missing' && row.state !== 'reviewed'}
        onMarkReviewed={markReviewed}
        onCopySource={() => {
          type(row.source)
          void save(row.source)
        }}
      />
    </VStack>
  )
}
