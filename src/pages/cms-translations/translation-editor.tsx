import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { type ReactNode, useEffect, useRef, useState } from 'react'

import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { STATE_LOOKS, toTally, toTranslationCell } from './to-translation-cell'
import {
  type FieldAssistantProps,
  TranslationFieldRow,
} from './translation-field-row'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationLocale,
  TranslationReviewOutcome,
  TranslationRow,
  TranslationSaveOutcome,
} from './translations-types'

const { editor: EDITOR_COPY, states: STATE_COPY } = TRANSLATIONS_MESSAGES

export interface TranslationEditorProps {
  /** Which document and locale: the panel's `itemKey`. */
  itemKey: string
  /** What the owner opened, e.g. "Bussola · EN". */
  title: string
  /** Its kind and most urgent texts. */
  description: string
  onClose: () => void
  locale: TranslationLocale
  rows: TranslationRow[]
  /** Instead of the fields: loading, not read, or gone. */
  placeholder?: ReactNode
  onSaveText: (field: string, text: string) => Promise<TranslationSaveOutcome>
  onMarkReviewed: (fields: string[]) => Promise<TranslationReviewOutcome>
  /** The AI assistant of a field, shown under it. */
  renderAssistant?: (props: FieldAssistantProps) => ReactNode
}

function toReviewMessage(outcome: TranslationReviewOutcome) {
  switch (outcome.kind) {
    case 'marked':
      return ''
    case 'stale':
      return EDITOR_COPY.stale
    case 'refused':
      return EDITOR_COPY.refused
  }
}

/** The state of the document's most urgent texts, beside its name. */
function DocumentState({ rows }: { rows: TranslationRow[] }) {
  const { state } = toTranslationCell(toTally(rows))
  return state === 'none' ? null : (
    <Token label={STATE_COPY[state]} color={STATE_LOOKS[state].color} />
  )
}

/**
 * One document side by side (board `Traduzioni`): the Italian and the
 * locale's text for every field written in Italian, each saved on its own.
 */
export function TranslationEditor({
  itemKey,
  title,
  description,
  onClose,
  locale,
  rows,
  placeholder,
  onSaveText,
  onMarkReviewed,
  renderAssistant,
}: TranslationEditorProps) {
  const [reviewMessage, setReviewMessage] = useState('')
  // The button is in the foot, its answer at the top of the body.
  const answer = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (reviewMessage !== '') {
      answer.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [reviewMessage])
  const unreviewedFields = rows
    .filter(({ state }) => state === 'to-review' || state === 'stale')
    .map(({ field }) => field)
  const hasFields = placeholder === undefined && rows.length > 0
  return (
    <CmsPanel
      isOpen
      itemKey={itemKey}
      title={title}
      description={description}
      badge={hasFields && <DocumentState rows={rows} />}
      onClose={onClose}
      footer={
        hasFields && (
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            label={EDITOR_COPY.markAllReviewed}
            isDisabled={unreviewedFields.length === 0}
            clickAction={async () => {
              setReviewMessage('')
              setReviewMessage(
                toReviewMessage(await onMarkReviewed(unreviewedFields)),
              )
            }}
          />
        )
      }
    >
      {placeholder}
      {placeholder === undefined && rows.length === 0 && (
        <CmsNotice tone="info" lead={EDITOR_COPY.nothing} />
      )}
      {/* Always there so a screen reader hears it; no height while empty. */}
      <Text
        ref={answer}
        type="supporting"
        role="status"
        color="secondary"
        className="empty:sr-only"
      >
        {reviewMessage}
      </Text>
      {rows.map((row) => (
        <TranslationFieldRow
          key={row.field}
          row={row}
          locale={locale}
          onSaveText={onSaveText}
          onMarkReviewed={(field) => onMarkReviewed([field])}
          {...(renderAssistant === undefined ? {} : { renderAssistant })}
        />
      ))}
    </CmsPanel>
  )
}
