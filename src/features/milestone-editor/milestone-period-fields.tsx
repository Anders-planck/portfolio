import { Grid } from '@astryxdesign/core/Grid'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Selector } from '@astryxdesign/core/Selector'
import { Switch } from '@astryxdesign/core/Switch'

import { useEntryError } from '../../entities/draft/entry-errors'
import type { MonthOfYear } from '../../entities/milestone/milestone-draft'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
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

/** A year input and a month Selector that edit one `MonthOfYear`. */
export function MonthOfYearFields({
  yearLabel,
  monthLabel,
  value,
  limits,
  onChange,
}: {
  yearLabel: string
  monthLabel: string
  value: MonthOfYear
  limits: Pick<PercorsoEditorLimits, 'year'>
  onChange: (value: MonthOfYear) => void
}) {
  const onYearError = useEntryError(yearLabel)
  return (
    <>
      <NumberInput
        label={yearLabel}
        onEntryErrorChange={onYearError}
        value={value.year}
        min={limits.year.min}
        max={limits.year.max}
        onChange={(year) => {
          onChange({ ...value, year })
        }}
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
 */
export function MilestonePeriodFields({
  startedOn,
  endedOn,
  limits,
  onChange,
}: {
  startedOn: MonthOfYear
  endedOn: MonthOfYear | null
  limits: Pick<PercorsoEditorLimits, 'year'>
  onChange: (period: {
    startedOn: MonthOfYear
    endedOn: MonthOfYear | null
  }) => void
}) {
  return (
    <>
      <Grid columns={2} gap={3} className="grid-cols-2">
        <MonthOfYearFields
          yearLabel={FIELDS.startYear}
          monthLabel={FIELDS.startMonth}
          value={startedOn}
          limits={limits}
          onChange={(next) => {
            onChange({ startedOn: next, endedOn })
          }}
        />
        {endedOn !== null && (
          <MonthOfYearFields
            yearLabel={FIELDS.endYear}
            monthLabel={FIELDS.endMonth}
            value={endedOn}
            limits={limits}
            onChange={(next) => {
              onChange({ startedOn, endedOn: next })
            }}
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
        value={endedOn === null}
        onChange={(isOngoing) => {
          onChange({ startedOn, endedOn: isOngoing ? null : { ...startedOn } })
        }}
      />
    </>
  )
}
