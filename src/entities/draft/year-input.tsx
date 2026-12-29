import { NumberInput } from '@astryxdesign/core/NumberInput'
import type { Ref } from 'react'

import { CMS_DATE_MESSAGES } from '../../shared/i18n/cms-date-messages'
import { FieldHint } from '../../shared/ui/field-hint'

/**
 * The year of a date in the CMS (a project's period, a step's). A year out of
 * `range` is not clamped: it is handed to `onYearHold`, never to
 * `onYearChange`, and while the caller holds it, it stays in the field with
 * the range said by the input (decisioni 4g). `error` speaks of the saved
 * year, red under it.
 */
export function YearInput({
  label,
  year,
  range,
  heldYear,
  error,
  onYearChange,
  onYearHold,
  onEntryErrorChange,
  inputRef,
}: {
  label: string
  year: number
  range: { min: number; max: number }
  heldYear: number | null
  error: string | null
  onYearChange: (year: number) => void
  onYearHold: (year: number | null) => void
  onEntryErrorChange?: ((error: unknown) => void) | undefined
  inputRef?: Ref<HTMLInputElement> | undefined
}) {
  const { min, max } = range
  // The input says a held year; the saved year's error goes under it.
  const shownError = heldYear === null ? error : null
  return (
    <FieldHint hint={shownError} isError>
      {(hintId) => (
        <NumberInput
          {...(inputRef !== undefined && { ref: inputRef })}
          label={label}
          aria-describedby={hintId}
          {...(onEntryErrorChange !== undefined && { onEntryErrorChange })}
          value={heldYear ?? year}
          onChange={(next) => {
            const isInRange = next >= min && next <= max
            onYearHold(isInRange ? null : next)
            if (isInRange) {
              onYearChange(next)
            }
          }}
          {...(heldYear !== null && {
            status: {
              type: 'error' as const,
              message: CMS_DATE_MESSAGES.yearError(min, max),
            },
          })}
          {...(shownError !== null && { status: { type: 'error' as const } })}
        />
      )}
    </FieldHint>
  )
}
