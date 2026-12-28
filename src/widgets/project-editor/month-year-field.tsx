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
 * A year out of range is not clamped: it stays in the field, marked, and is
 * handed to `onYearHold` instead of being saved (decisioni 4g).
 */
export function MonthYearField({
  label,
  value,
  onChange,
  heldYear,
  onYearHold,
}: {
  label: string
  value: MonthYear
  onChange: (value: MonthYear) => void
  /** The year typed out of range, kept by the page; absent when none. */
  heldYear?: number | undefined
  onYearHold?: ((year: number | null) => void) | undefined
}) {
  const yearLabel = `${label} · ${FIELD_COPY.year}`
  const onYearError = useEntryError(yearLabel)
  return (
    <>
      <NumberInput
        label={yearLabel}
        onEntryErrorChange={onYearError}
        value={heldYear ?? value.year}
        onChange={(year) => {
          const isInRange = year >= FIRST_YEAR && year <= LAST_YEAR
          onYearHold?.(isInRange ? null : year)
          if (isInRange) {
            onChange({ ...value, year })
          }
        }}
        {...(heldYear !== undefined && {
          status: {
            type: 'error' as const,
            message: FIELD_COPY.yearError(FIRST_YEAR, LAST_YEAR),
          },
        })}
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
