import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import {
  toContentLabel,
  toContentName,
  toTranslationCell,
  type TranslationCell,
} from './to-translation-cell'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationLocale,
  TranslationOverview,
  TranslationOverviewRow,
  TranslationTarget,
} from './translations-types'

const { matrix: MATRIX_COPY } = TRANSLATIONS_MESSAGES

const TRANSLATION_LOCALES: readonly TranslationLocale[] = ['en', 'fr', 'de']

/** The board's tints, one per state. */
const CELL_CLASSES: Record<TranslationCell['state'], string> = {
  missing: 'bg-muted text-secondary',
  'to-review': 'bg-warning-muted text-on-warning-muted',
  stale: 'bg-info-muted text-on-info-muted',
  reviewed: 'bg-success-muted text-on-success-muted',
  none: '',
}

export interface TranslationMatrixProps {
  overview: TranslationOverview
  selected: TranslationTarget | null
  onSelect: (target: TranslationTarget) => void
}

function isSelectedCell(
  selected: TranslationTarget | null,
  row: TranslationOverviewRow,
  locale: TranslationLocale,
) {
  return (
    selected?.locale === locale &&
    selected.document.collection === row.collection &&
    selected.document.key === row.key
  )
}

/** One line of the table, spaced like the board's: tighter on phones. */
function MatrixLine({
  className,
  children,
}: {
  className: string
  children: ReactNode
}) {
  const isPhone = useIsPhoneCms()
  return (
    <HStack
      role="row"
      align="center"
      className={`bg-surface py-1.5 ${isPhone ? 'gap-1.5 px-2.5' : 'gap-2 px-3.5'} ${className}`}
    >
      {children}
    </HStack>
  )
}

/** A column of fixed width beside the content's name. */
function MatrixColumn({
  role = 'cell',
  children,
}: {
  role?: 'cell' | 'columnheader'
  children: ReactNode
}) {
  const isPhone = useIsPhoneCms()
  return (
    <VStack
      role={role}
      align="center"
      className={`shrink-0 ${isPhone ? 'w-17' : 'w-22'}`}
    >
      {children}
    </VStack>
  )
}

function ColumnName({ name }: { name: string }) {
  return (
    <Text type="supporting" weight="semibold" color="secondary">
      {name}
    </Text>
  )
}

function LocaleCell({
  row,
  locale,
  selected,
  onSelect,
}: {
  row: TranslationOverviewRow
  locale: TranslationLocale
} & Pick<TranslationMatrixProps, 'selected' | 'onSelect'>) {
  const tally = row.cells.find((cell) => cell.locale === locale)?.tally
  if (tally === undefined) {
    return null
  }
  const cell = toTranslationCell(tally)
  if (cell.state === 'none') {
    return <Text color="secondary">{cell.label}</Text>
  }
  const isSelected = isSelectedCell(selected, row, locale)
  return (
    <Button
      variant="ghost"
      // 36px drawn, as the board; the touch area reaches 44px.
      className={`relative h-auto min-h-9 w-full rounded-sm px-1 py-0.5 text-xs leading-tight whitespace-normal after:absolute after:inset-x-0 after:-inset-y-1 ${CELL_CLASSES[cell.state]} ${isSelected ? 'outline-2 outline-offset-2 outline-(--focus-outline-color) outline-solid' : ''}`}
      label={cell.label}
      aria-label={MATRIX_COPY.openCell(
        toContentLabel(row),
        TRANSLATIONS_MESSAGES.languages[locale],
        cell.label,
      )}
      aria-pressed={isSelected}
      onClick={() => {
        onSelect({
          document: { collection: row.collection, key: row.key },
          locale,
        })
      }}
    />
  )
}

function MatrixHeader() {
  const isPhone = useIsPhoneCms()
  return (
    <MatrixLine className="min-h-8.5">
      <VStack role="columnheader" className="min-w-0 flex-1">
        <ColumnName name={MATRIX_COPY.columns.content} />
      </VStack>
      {!isPhone && (
        <MatrixColumn role="columnheader">
          <ColumnName name={MATRIX_COPY.columns.source} />
        </MatrixColumn>
      )}
      {TRANSLATION_LOCALES.map((locale) => (
        <MatrixColumn key={locale} role="columnheader">
          <ColumnName name={TRANSLATIONS_MESSAGES.languages[locale]} />
        </MatrixColumn>
      ))}
    </MatrixLine>
  )
}

/**
 * Stato per contenuto (boards `Traduzioni*`): every document against the
 * three locales it is translated into. A cell opens that document in that
 * locale beside its Italian. Phones leave out the Italian column.
 */
export function TranslationMatrix({
  overview,
  selected,
  onSelect,
}: TranslationMatrixProps) {
  const isPhone = useIsPhoneCms()
  if (overview.length === 0) {
    return <CmsEmpty title={MATRIX_COPY.empty} />
  }
  return (
    <VStack
      role="table"
      aria-label={MATRIX_COPY.tableLabel}
      className="border-border divide-overlay-pressed divide-y overflow-hidden rounded-lg border"
    >
      <MatrixHeader />
      {overview.map((row) => {
        const { name, kind } = toContentName(row)
        return (
          <MatrixLine
            key={`${row.collection}/${row.key}`}
            className="min-h-12.5"
          >
            <VStack role="rowheader" className="min-w-0 flex-1">
              <Text weight="semibold">{name}</Text>
              {kind !== null && (
                <Text type="supporting" color="secondary">
                  {kind}
                </Text>
              )}
            </VStack>
            {!isPhone && (
              <MatrixColumn>
                <Text type="supporting" color="secondary">
                  {MATRIX_COPY.sourceCell}
                </Text>
              </MatrixColumn>
            )}
            {TRANSLATION_LOCALES.map((locale) => (
              <MatrixColumn key={locale}>
                <LocaleCell {...{ row, locale, selected, onSelect }} />
              </MatrixColumn>
            ))}
          </MatrixLine>
        )
      })}
    </VStack>
  )
}
