import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'
import { Heading } from '@astryxdesign/core/Text'

import { TranslationFieldRow } from './translation-field-row'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationRow,
  TranslationSaveOutcome,
} from './translations-types'

const { editor: EDITOR_COPY } = TRANSLATIONS_MESSAGES

export interface TranslationEditorProps {
  /** What the owner opened, e.g. "Progetto · Bussola · EN". */
  title: string
  language: string
  rows: TranslationRow[]
  onSaveText: (field: string, text: string) => Promise<TranslationSaveOutcome>
  onMarkReviewed: (fields: string[]) => Promise<{ marked: number }>
}

/**
 * One document side by side (mockup `cms-traduzioni`): the Italian and the
 * locale's text for every field written in Italian, each saved on its own.
 */
export function TranslationEditor({
  title,
  language,
  rows,
  onSaveText,
  onMarkReviewed,
}: TranslationEditorProps) {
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
              await onMarkReviewed(unreviewedFields)
            }}
          />
          {rows.map((row) => (
            <TranslationFieldRow
              key={row.field}
              row={row}
              language={language}
              onSaveText={onSaveText}
              onMarkReviewed={(field) => onMarkReviewed([field])}
            />
          ))}
        </>
      )}
    </VStack>
  )
}
