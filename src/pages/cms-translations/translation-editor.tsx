import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'
import { Heading, Text } from '@astryxdesign/core/Text'
import { type ReactNode, useState } from 'react'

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

const { editor: EDITOR_COPY } = TRANSLATIONS_MESSAGES

export interface TranslationEditorProps {
  /** What the owner opened, e.g. "Progetto · Bussola · EN". */
  title: string
  locale: TranslationLocale
  language: string
  rows: TranslationRow[]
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

/**
 * One document side by side (mockup `cms-traduzioni`): the Italian and the
 * locale's text for every field written in Italian, each saved on its own.
 */
export function TranslationEditor({
  title,
  locale,
  language,
  rows,
  onSaveText,
  onMarkReviewed,
  renderAssistant,
}: TranslationEditorProps) {
  const [reviewMessage, setReviewMessage] = useState('')
  const unreviewedFields = rows
    .filter(({ state }) => state === 'to-review' || state === 'stale')
    .map(({ field }) => field)
  return (
    <VStack gap={4}>
      <Heading level={2}>{title}</Heading>
      {rows.length === 0 ? (
        <Banner status="info" title={EDITOR_COPY.nothing} />
      ) : (
        <>
          <Button
            label={EDITOR_COPY.markAllReviewed}
            isDisabled={unreviewedFields.length === 0}
            clickAction={async () => {
              setReviewMessage(
                toReviewMessage(await onMarkReviewed(unreviewedFields)),
              )
            }}
          />
          <Text type="label" role="status" color="secondary">
            {reviewMessage}
          </Text>
          {rows.map((row) => (
            <TranslationFieldRow
              key={row.field}
              row={row}
              locale={locale}
              language={language}
              onSaveText={onSaveText}
              onMarkReviewed={(field) => onMarkReviewed([field])}
              {...(renderAssistant === undefined ? {} : { renderAssistant })}
            />
          ))}
        </>
      )}
    </VStack>
  )
}
