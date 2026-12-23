import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Token } from '@astryxdesign/core/Token'
import { type ReactNode, useEffect, useRef, useState } from 'react'

import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { toFieldLabel } from '../../shared/i18n/to-field-label'
import {
  type FieldSaveState,
  toReviewState,
  toSaveMessage,
  toSaveState,
} from './field-save-state'
import { STATE_COLORS } from './to-translation-cell'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationLocale,
  TranslationReviewOutcome,
  TranslationRow,
  TranslationSaveOutcome,
} from './translations-types'

const { editor: EDITOR_COPY, states: STATE_COPY } = TRANSLATIONS_MESSAGES

const SOURCE_LANGUAGE = 'it'

const BODY_FIELD = 'body'
/** A body is long Markdown; every other field is a line or a short paragraph. */
const BODY_ROWS = 10
const SHORT_FIELD_ROWS = 3

/** The language a text is written in, for screen readers and spell checking. */
function toLanguageRef(language: string) {
  return (element: HTMLElement | null) => {
    element?.setAttribute('lang', language)
  }
}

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
}

export interface TranslationFieldRowProps {
  /** The assistant of the field, put under it; absent where there is none. */
  renderAssistant?: (props: FieldAssistantProps) => ReactNode
  row: TranslationRow
  locale: TranslationLocale
  onSaveText: (field: string, text: string) => Promise<TranslationSaveOutcome>
  onMarkReviewed: (field: string) => Promise<TranslationReviewOutcome>
}

/**
 * A text typed and not yet sent is saved when its field goes away: a panel
 * closed by Escape unmounts a focused field without a blur.
 */
function useSaveOnLeave(save: (text: string) => Promise<boolean>) {
  const unsent = useRef<string | null>(null)
  const latestSave = useRef(save)
  useEffect(() => {
    latestSave.current = save
  })
  useEffect(
    () => () => {
      if (unsent.current !== null) {
        void latestSave.current(unsent.current)
      }
    },
    [],
  )
  return unsent
}

/** The Italian a translation is written from, read only. */
function SourceText({ text }: { text: string }) {
  return (
    <VStack
      className="bg-muted rounded-lg px-3 py-2.5"
      ref={toLanguageRef(SOURCE_LANGUAGE)}
    >
      <Text type="supporting" color="secondary">
        {EDITOR_COPY.sourceCaption}
      </Text>
      <Text as="p" className="leading-normal whitespace-pre-wrap">
        {text}
      </Text>
    </VStack>
  )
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
  const [draft, setDraft] = useState(row.text)
  // A text that changed elsewhere (or was just saved) replaces the draft.
  const [seenText, setSeenText] = useState(row.text)
  if (row.text !== seenText) {
    setSeenText(row.text)
    setDraft(row.text)
  }
  const [saveState, setSaveState] = useState<FieldSaveState>({ kind: 'idle' })
  const takeRefusal = useBackendRefusal()
  const label = toFieldLabel(row.field)

  /** Saves the text if it changed; false when it could not be saved. */
  const save = async (text: string) => {
    unsent.current = null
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

  const unsent = useSaveOnLeave(save)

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
    >
      <HStack justify="between" align="center" gap={2}>
        <Text type="label" size="sm" weight="semibold">
          {label}
        </Text>
        <Token label={STATE_COPY[row.state]} color={STATE_COLORS[row.state]} />
      </HStack>
      <SourceText text={row.source} />
      <TextArea
        label={TRANSLATIONS_MESSAGES.languageNames[locale]}
        value={draft}
        rows={toRowCount(row.field)}
        onChange={(text) => {
          unsent.current = text
          setDraft(text)
        }}
        onBlur={() => void save(draft)}
        ref={toLanguageRef(locale)}
      />
      <Text type="supporting" role="status" color="secondary">
        {toSaveMessage(saveState)}
      </Text>
      {renderAssistant?.({
        field: row.field,
        currentText: draft,
        onApply: (text) => {
          setDraft(text)
          void save(text)
        },
      })}
      <FieldActions
        label={label}
        canReview={row.state !== 'missing' && row.state !== 'reviewed'}
        onMarkReviewed={markReviewed}
        onCopySource={() => {
          setDraft(row.source)
          void save(row.source)
        }}
      />
    </VStack>
  )
}
