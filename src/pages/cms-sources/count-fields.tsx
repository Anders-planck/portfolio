import type { ISODateString } from '@astryxdesign/core/Calendar'
import { DateInput } from '@astryxdesign/core/DateInput'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { TextArea } from '@astryxdesign/core/TextArea'

import { markRequired } from './mark-required'
import { SOURCES_MESSAGES } from './sources-messages'

const MESSAGES = SOURCES_MESSAGES.manualCount

export interface CountDraft {
  value: number | null
  countedOn: ISODateString
  evidence: string
}

function isIsoDateString(value: string): value is ISODateString {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

/** Today as `YYYY-MM-DD` (UTC), the latest day a count can have been made. */
export function toTodayIsoDate(): ISODateString {
  const today = new Date().toISOString().slice(0, 10)
  if (!isIsoDateString(today)) {
    throw new Error(`Unexpected ISO date: ${today}`)
  }
  return today
}

/** `YYYY-MM-DD` as the epoch ms of that day at midnight UTC. */
export function toEpochMsFromIsoDate(isoDate: ISODateString) {
  return Date.parse(`${isoDate}T00:00:00Z`)
}

/** `YYYY-MM-DD` as the owner writes a day, `GG/MM/AAAA`. */
function formatItalianDay(isoDate: ISODateString) {
  return isoDate.split('-').reverse().join('/')
}

/** A new count: the figure, its day and how it was counted. */
export function CountFields({
  count,
  today,
  onValueChange,
  onCountedOnChange,
  onEvidenceChange,
  onValueError,
  onCountedOnError,
}: {
  count: CountDraft
  today: ISODateString
  onValueChange: (value: number | null) => void
  onCountedOnChange: (countedOn: ISODateString) => void
  onEvidenceChange: (evidence: string) => void
  /** Whether the field holds text it rejects, so `count` is not what shows. */
  onValueError: (isWrong: boolean) => void
  onCountedOnError: (isWrong: boolean) => void
}) {
  return (
    <>
      <NumberInput
        label={MESSAGES.value}
        value={count.value}
        onChange={onValueChange}
        onEntryErrorChange={(error) => {
          onValueError(error !== null)
        }}
        ref={markRequired}
      />
      <DateInput
        label={MESSAGES.countedOn}
        weekStartsOn="mon"
        description={MESSAGES.countedOnHint}
        format={formatItalianDay}
        value={count.countedOn}
        max={today}
        onEntryErrorChange={(error) => {
          onCountedOnError(error !== null)
        }}
        onChange={(isoDate) => {
          onCountedOnChange(isoDate ?? today)
        }}
        ref={markRequired}
      />
      <TextArea
        label={MESSAGES.evidence}
        description={MESSAGES.evidenceHint}
        value={count.evidence}
        onChange={onEvidenceChange}
        ref={markRequired}
      />
    </>
  )
}
