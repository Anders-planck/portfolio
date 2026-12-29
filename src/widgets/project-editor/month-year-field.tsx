import { Selector } from '@astryxdesign/core/Selector'
import { useEffect, useRef } from 'react'

import { useEntryError } from '../../entities/draft/entry-errors'
import { YearInput } from '../../entities/draft/year-input'
import { CMS_DATE_MESSAGES } from '../../shared/i18n/cms-date-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** The years the period fields accept. */
const YEAR_RANGE = { min: 1990, max: 2099 }
const NO_MONTH = ''
const MONTH_OPTIONS = [
  { value: NO_MONTH, label: FIELD_COPY.noMonth },
  ...CMS_DATE_MESSAGES.months.map((label, monthIndex) => ({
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
 * handed to `onYearHold` instead of being saved (decisioni 4g). A block
 * Controlli finds on the saved year is said under it, and a row of Controlli
 * that leads here gives the year the focus.
 */
export function MonthYearField({
  label,
  value,
  onChange,
  heldYear,
  onYearHold,
  yearBlock,
  isYearReached = false,
}: {
  label: string
  value: MonthYear
  onChange: (value: MonthYear) => void
  /** The year typed out of range, kept by the page; absent when none. */
  heldYear?: number | undefined
  onYearHold?: ((year: number | null) => void) | undefined
  /** What Controlli says about the saved year; absent when nothing. */
  yearBlock?: string | undefined
  isYearReached?: boolean
}) {
  const yearLabel = `${label} · ${FIELD_COPY.year}`
  const onYearError = useEntryError(yearLabel)
  const yearInput = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (isYearReached) {
      yearInput.current?.focus()
    }
  }, [isYearReached])
  return (
    <>
      <YearInput
        label={yearLabel}
        year={value.year}
        range={YEAR_RANGE}
        heldYear={heldYear ?? null}
        error={yearBlock ?? null}
        onYearChange={(year) => {
          onChange({ ...value, year })
        }}
        onYearHold={(year) => {
          onYearHold?.(year)
        }}
        onEntryErrorChange={onYearError}
        inputRef={yearInput}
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
