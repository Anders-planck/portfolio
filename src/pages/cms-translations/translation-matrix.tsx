import { Button } from '@astryxdesign/core/Button'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'

import { toContentLabel, toTranslationCell } from './to-translation-cell'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationLocale,
  TranslationOverview,
  TranslationOverviewRow,
  TranslationTarget,
} from './translations-types'

const { matrix: MATRIX_COPY } = TRANSLATIONS_MESSAGES

const TRANSLATION_LOCALES: readonly TranslationLocale[] = ['en', 'fr', 'de']

export interface TranslationMatrixProps {
  overview: TranslationOverview
  selected: TranslationTarget | null
  onSelect: (target: TranslationTarget) => void
}

function toRowKey({ collection, key }: TranslationOverviewRow) {
  return `${collection}/${key}`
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

function toLocaleColumn(
  locale: TranslationLocale,
  { selected, onSelect }: Omit<TranslationMatrixProps, 'overview'>,
): TableColumn<TranslationOverviewRow> {
  const language = TRANSLATIONS_MESSAGES.languages[locale]
  return {
    key: locale,
    header: language,
    renderCell: (row) => {
      const tally = row.cells.find((cell) => cell.locale === locale)?.tally
      if (tally === undefined) {
        return null
      }
      const cell = toTranslationCell(tally)
      if (cell.state === 'none') {
        return <Text color="secondary">{cell.label}</Text>
      }
      return (
        <Button
          size="sm"
          variant={isSelectedCell(selected, row, locale) ? 'primary' : 'ghost'}
          label={cell.label}
          aria-label={MATRIX_COPY.openCell(
            toContentLabel(row),
            language,
            cell.label,
          )}
          onClick={() => {
            onSelect({
              document: { collection: row.collection, key: row.key },
              locale,
            })
          }}
        />
      )
    },
  }
}

/**
 * Stato per contenuto (mockup `cms-traduzioni`): every document against the
 * three locales it is translated into. A cell opens that document in that
 * locale beside its Italian.
 */
export function TranslationMatrix({
  overview,
  selected,
  onSelect,
}: TranslationMatrixProps) {
  if (overview.length === 0) {
    return <Text color="secondary">{MATRIX_COPY.empty}</Text>
  }
  const columns: TableColumn<TranslationOverviewRow>[] = [
    {
      key: 'content',
      header: MATRIX_COPY.columns.content,
      renderCell: (row) => toContentLabel(row),
    },
    {
      key: 'it',
      header: MATRIX_COPY.columns.source,
      renderCell: () => <Text color="secondary">{MATRIX_COPY.sourceCell}</Text>,
    },
    ...TRANSLATION_LOCALES.map((locale) =>
      toLocaleColumn(locale, { selected, onSelect }),
    ),
  ]
  return (
    <Table
      aria-label={MATRIX_COPY.tableLabel}
      data={overview.map((row) => ({ ...row, id: toRowKey(row) }))}
      columns={columns}
      idKey="id"
    />
  )
}
