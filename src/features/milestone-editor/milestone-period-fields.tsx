import { Grid } from '@astryxdesign/core/Grid'
import { Selector } from '@astryxdesign/core/Selector'
import { Switch } from '@astryxdesign/core/Switch'
import { useState } from 'react'

import { useEntryError, useHeldField } from '../../entities/draft/entry-errors'
import { YearInput } from '../../entities/draft/year-input'
import { isEndBeforeStart } from '../../entities/milestone/is-end-before-start'
import type { MonthOfYear } from '../../entities/milestone/milestone-draft'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
import { CMS_DATE_MESSAGES } from '../../shared/i18n/cms-date-messages'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import {
  toMonthFromOptionValue,
  toMonthOptions,
  WHOLE_YEAR_VALUE,
} from './to-month-options'

const FIELDS = CMS_PERCORSO_MESSAGES.editor.fields
const MONTH_OPTIONS = toMonthOptions(
  CMS_PERCORSO_MESSAGES.editor.wholeYear,
  'it',
)

interface Period {
  startedOn: MonthOfYear
  endedOn: MonthOfYear | null
}

/**
 * A year input and a month Selector that edit one `MonthOfYear`. A year out
 * of range is not clamped: it stays in the field, said as the Scheda says it,
 * and is not handed back. `periodError` is said under the year in red.
 */
export function MonthOfYearFields({
  yearLabel,
  monthLabel,
  value,
  limits,
  onChange,
  periodError = null,
}: {
  yearLabel: string
  monthLabel: string
  value: MonthOfYear
  limits: Pick<PercorsoEditorLimits, 'year'>
  onChange: (value: MonthOfYear) => void
  periodError?: string | null
}) {
  const onYearError = useEntryError(yearLabel)
  const [heldYear, setHeldYear] = useState<number | null>(null)
  useHeldField(yearLabel, heldYear !== null)
  return (
    <>
      <YearInput
        label={yearLabel}
        year={value.year}
        range={limits.year}
        heldYear={heldYear}
        error={periodError}
        onYearChange={(year) => {
          onChange({ ...value, year })
        }}
        onYearHold={setHeldYear}
        onEntryErrorChange={onYearError}
      />
      <Selector
        label={monthLabel}
        value={value.month === null ? WHOLE_YEAR_VALUE : String(value.month)}
        options={MONTH_OPTIONS}
        onChange={(option) => {
          onChange({ ...value, month: toMonthFromOptionValue(option) })
        }}
      />
    </>
  )
}

/**
 * The period of a step: when it began and, unless it is going on, when it
 * ended. Both dates go back together, so the server checks them as a pair.
 * An end before the start, which the server refuses, stays in the fields with
 * the start said under the end, and is not handed back.
 */
export function MilestonePeriodFields({
  startedOn,
  endedOn,
  limits,
  onChange,
}: Period & {
  limits: Pick<PercorsoEditorLimits, 'year'>
  onChange: (period: Period) => void
}) {
  const [heldPeriod, setHeldPeriod] = useState<Period | null>(null)
  useHeldField(FIELDS.endYear, heldPeriod !== null)
  const shown = heldPeriod ?? { startedOn, endedOn }
  const handOver = (period: Period) => {
    const isBackwards =
      period.endedOn !== null &&
      isEndBeforeStart(period.startedOn, period.endedOn)
    setHeldPeriod(isBackwards ? period : null)
    if (!isBackwards) {
      onChange(period)
    }
  }
  return (
    <>
      <Grid columns={2} gap={3} className="grid-cols-2">
        <MonthOfYearFields
          yearLabel={FIELDS.startYear}
          monthLabel={FIELDS.startMonth}
          value={shown.startedOn}
          limits={limits}
          onChange={(next) => {
            handOver({ startedOn: next, endedOn: shown.endedOn })
          }}
        />
        {shown.endedOn !== null && (
          <MonthOfYearFields
            yearLabel={FIELDS.endYear}
            monthLabel={FIELDS.endMonth}
            value={shown.endedOn}
            limits={limits}
            onChange={(next) => {
              handOver({ startedOn: shown.startedOn, endedOn: next })
            }}
            periodError={
              heldPeriod === null
                ? null
                : CMS_DATE_MESSAGES.endBeforeStart(heldPeriod.startedOn)
            }
          />
        )}
      </Grid>
      <Switch
        label={FIELDS.isOngoing}
        labelPosition="start"
        labelSpacing="spread"
        width="100%"
        // The row is as tall as its toggle, as the boards draw it.
        className="-my-1.5"
        value={shown.endedOn === null}
        onChange={(isOngoing) => {
          handOver({
            startedOn: shown.startedOn,
            endedOn: isOngoing ? null : { ...shown.startedOn },
          })
        }}
      />
    </>
  )
}
