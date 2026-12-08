import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Token } from '@astryxdesign/core/Token'
import { useState } from 'react'

import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { toFieldLabel } from './to-field-label'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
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
      return { kind: 'refused' }
  }
}

const BODY_FIELD = 'body'
/** A body is long Markdown; every other field is a line or a short paragraph. */
const BODY_ROWS = 10
const SHORT_FIELD_ROWS = 3

function toRowCount(field: string) {
  return field === BODY_FIELD ? BODY_ROWS : SHORT_FIELD_ROWS
}

export interface TranslationFieldRowProps {
  row: TranslationRow
  language: string
  onSaveText: (field: string, text: string) => Promise<TranslationSaveOutcome>
  onMarkReviewed: (field: string) => Promise<{ marked: number }>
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
  language,
  onSaveText,
  onMarkReviewed,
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
      const { marked } = await onMarkReviewed(row.field)
      setSaveState(
        marked === 0 ? { kind: 'nothing-to-mark' } : { kind: 'idle' },
      )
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
        />
        <TextArea
          label={EDITOR_COPY.targetLabel(label, language)}
          value={draft}
          rows={toRowCount(row.field)}
          onChange={setDraft}
          onBlur={() => void save(draft)}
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
    case 'nothing-to-mark':
      return EDITOR_COPY.nothingToMark
  }
}
