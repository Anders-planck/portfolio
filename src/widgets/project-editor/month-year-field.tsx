import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Selector } from '@astryxdesign/core/Selector'
import { useEffect, useRef } from 'react'

import { useEntryError } from '../../entities/draft/entry-errors'
import { CMS_DATE_MESSAGES } from '../../shared/i18n/cms-date-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { FieldHint } from '../../shared/ui/field-hint'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** The years the period fields accept. */
const FIRST_YEAR = 1990
const LAST_YEAR = 2099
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
  // A year out of range is said by the input; a block, under it in red.
  const block = heldYear === undefined ? (yearBlock ?? null) : null
  return (
    <>
      <FieldHint hint={block} isError>
        {(hintId) => (
          <NumberInput
            ref={yearInput}
            label={yearLabel}
            aria-describedby={hintId}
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
            {...(block !== null && { status: { type: 'error' as const } })}
          />
        )}
      </FieldHint>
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
