import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Token } from '@astryxdesign/core/Token'
import { type ReactNode, useState } from 'react'

import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { toFieldLabel } from '../../shared/i18n/to-field-label'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationLocale,
  TranslationReviewOutcome,
  TranslationRow,
  TranslationSaveOutcome,
} from './translations-types'

const { editor: EDITOR_COPY, states: STATE_COPY } = TRANSLATIONS_MESSAGES

/** Where the last attempt to save this field ended. */
type FieldSaveState =
  | { kind: 'idle' }
  | { kind: 'saved' }
  | { kind: 'failed' }
  | { kind: 'stale' }
  | { kind: 'refused' }
  | { kind: 'too-long' }
  | { kind: 'nothing-to-mark' }

// Grid takes its column width in px: the Italian beside the translation on a
// wide screen, one above the other on a phone.
const FIELD_MIN_WIDTH_PX = 280

const STATE_COLORS = {
  missing: 'red',
  'to-review': 'yellow',
  stale: 'orange',
  reviewed: 'green',
} as const

function toSaveState(outcome: TranslationSaveOutcome): FieldSaveState {
  switch (outcome.kind) {
    case 'saved':
      return { kind: 'saved' }
    case 'stale':
      return { kind: 'stale' }
    case 'refused':
      return outcome.reason === 'too-long'
        ? { kind: 'too-long' }
        : { kind: 'refused' }
  }
}

function toReviewState(outcome: TranslationReviewOutcome): FieldSaveState {
  switch (outcome.kind) {
    case 'marked':
      return outcome.marked === 0
        ? { kind: 'nothing-to-mark' }
        : { kind: 'idle' }
    case 'stale':
      return { kind: 'stale' }
    case 'refused':
      return { kind: 'refused' }
  }
}

const BODY_FIELD = 'body'
/** A body is long Markdown; every other field is a line or a short paragraph. */
const BODY_ROWS = 10
const SHORT_FIELD_ROWS = 3

/** The language a text is written in, for screen readers and spell checking. */
const SOURCE_LANGUAGE = 'it'

function toLanguageRef(language: string) {
  return (element: HTMLTextAreaElement | null) => {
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
  language: string
  onSaveText: (field: string, text: string) => Promise<TranslationSaveOutcome>
  onMarkReviewed: (field: string) => Promise<TranslationReviewOutcome>
}

/**
 * One field side by side: the Italian, read only, and the locale's text.
 * The text saves when the owner leaves the field, and only that field is
 * written. "Copia l'originale" is for what is not translated (a name, a
 * technical word); "Segna come rivista" says the owner read it against the
 * Italian as it is now.
 */
export function TranslationFieldRow({
  row,
  locale,
  language,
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
    <VStack gap={2}>
      <Grid columns={{ minWidth: FIELD_MIN_WIDTH_PX, max: 2 }} gap={4}>
        <TextArea
          label={EDITOR_COPY.sourceLabel(label)}
          value={row.source}
          rows={toRowCount(row.field)}
          isReadOnly
          ref={toLanguageRef(SOURCE_LANGUAGE)}
        />
        <TextArea
          label={EDITOR_COPY.targetLabel(label, language)}
          value={draft}
          rows={toRowCount(row.field)}
          onChange={setDraft}
          onBlur={() => void save(draft)}
          ref={toLanguageRef(locale)}
        />
      </Grid>
      <HStack gap={2} align="center" wrap="wrap">
        <Token label={STATE_COPY[row.state]} color={STATE_COLORS[row.state]} />
        <Button
          size="sm"
          label={EDITOR_COPY.copySource(label)}
          onClick={() => {
            setDraft(row.source)
            void save(row.source)
          }}
        />
        <Button
          size="sm"
          variant="primary"
          label={EDITOR_COPY.markReviewed(label)}
          isDisabled={row.state === 'missing' || row.state === 'reviewed'}
          clickAction={markReviewed}
        />
        <Text type="label" role="status" color="secondary">
          {toSaveMessage(saveState)}
        </Text>
      </HStack>
      {renderAssistant?.({
        field: row.field,
        currentText: draft,
        onApply: (text) => {
          setDraft(text)
          void save(text)
        },
      })}
    </VStack>
  )
}

function toSaveMessage(saveState: FieldSaveState) {
  switch (saveState.kind) {
    case 'idle':
      return ''
    case 'saved':
      return EDITOR_COPY.saved
    case 'failed':
      return EDITOR_COPY.saveFailed
    case 'stale':
      return EDITOR_COPY.stale
    case 'refused':
      return EDITOR_COPY.refused
    case 'too-long':
      return EDITOR_COPY.tooLong
    case 'nothing-to-mark':
      return EDITOR_COPY.nothingToMark
  }
}
