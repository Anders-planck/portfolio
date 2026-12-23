import { FieldStatus } from '@astryxdesign/core/FieldStatus'
import { VStack } from '@astryxdesign/core/Stack'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import { useId } from 'react'

/** An instant as the field writes it: `YYYY-MM-DDTHH:MM`, in local time. */
export function toLocalDateTime(at: number): string {
  const offset = new Date(at).getTimezoneOffset() * 60_000
  return new Date(at - offset).toISOString().slice(0, 16)
}

export interface ScheduleFieldProps {
  label: string
  /** `YYYY-MM-DDTHH:MM` in the owner's time zone, or `''`. */
  value: string
  onChange: (value: string) => void
  /** The earliest time the browser's picker offers. */
  min: string
  errorMessage: string | undefined
}

/**
 * The date and time of a scheduled release. A native input, against UI-01:
 * Astryx has no single date-and-time field (`DateTimeInput` is two fields,
 * which do not fit where the board draws one), and the browser's own control
 * is a real date picker (PLAN 22).
 */
export function ScheduleField({
  label,
  value,
  onChange,
  min,
  errorMessage,
}: ScheduleFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const hasError = errorMessage !== undefined
  return (
    <VStack gap={1} className="min-w-0 flex-1">
      <label htmlFor={id}>
        <VisuallyHidden>{label}</VisuallyHidden>
        <input
          id={id}
          type="datetime-local"
          className="bg-surface border-border-strong aria-invalid:border-error h-11 w-full min-w-0 rounded-md border px-3 py-2"
          value={value}
          min={min}
          aria-invalid={hasError}
          {...(hasError ? { 'aria-describedby': errorId } : {})}
          onChange={(event) => {
            onChange(event.target.value)
          }}
        />
      </label>
      {hasError && (
        <FieldStatus id={errorId} type="error" message={errorMessage} />
      )}
    </VStack>
  )
}
