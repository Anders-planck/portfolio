import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Selector } from '@astryxdesign/core/Selector'

import { useEntryError } from '../../entities/draft/entry-errors'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** The years the period fields accept. */
const FIRST_YEAR = 1990
const LAST_YEAR = 2099
const NO_MONTH = ''
const MONTH_OPTIONS = [
  { value: NO_MONTH, label: FIELD_COPY.noMonth },
  ...FIELD_COPY.months.map((label, monthIndex) => ({
    value: String(monthIndex + 1),
    label,
  })),
]

/** A date at month precision: a year and, optionally, a month. */
export interface MonthYear {
  year: number
  month: number | null
}

/**
 * One date of a project's period (start or end): the year and, if the owner
 * wants, the month. Dates are fields of their own, never prose (ADR 0004).
 */
export function MonthYearField({
  label,
  value,
  onChange,
}: {
  label: string
  value: MonthYear
  onChange: (value: MonthYear) => void
}) {
  const yearLabel = `${label} · ${FIELD_COPY.year}`
  const onYearError = useEntryError(yearLabel)
  return (
    <>
      <NumberInput
        label={yearLabel}
        onEntryErrorChange={onYearError}
        value={value.year}
        min={FIRST_YEAR}
        max={LAST_YEAR}
        onChange={(year) => {
          onChange({ ...value, year })
        }}
      />
      <Selector
        label={`${label} · ${FIELD_COPY.month}`}
        options={MONTH_OPTIONS}
        value={value.month === null ? NO_MONTH : String(value.month)}
        onChange={(month) => {
          onChange({
            ...value,
            month: month === NO_MONTH ? null : Number(month),
          })
        }}
      />
    </>
  )
}
