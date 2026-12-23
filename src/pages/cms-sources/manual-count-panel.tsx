import { Button } from '@astryxdesign/core/Button'
import type { ISODateString } from '@astryxdesign/core/Calendar'
import { DateInput } from '@astryxdesign/core/DateInput'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Token } from '@astryxdesign/core/Token'
import type { FunctionArgs, FunctionReturnType } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { markRequired } from './mark-required'
import { SourceFacts } from './source-facts'
import { SOURCE_BADGE_COLORS } from './source-panel'
import { SOURCES_MESSAGES } from './sources-messages'
import { type SourceRow, toSourceRowViewFromRow } from './to-source-row-view'

type ManualCount = FunctionArgs<typeof api.metrics.recordManualCount>
type ManualCountOutcome = FunctionReturnType<
  typeof api.metrics.recordManualCount
>
type Problem = Extract<
  ManualCountOutcome,
  { kind: 'rejected' }
>['problems'][number]

export interface ManualCountPanelProps {
  row: SourceRow
  onClose: () => void
  onRecordManualCount: (count: ManualCount) => Promise<ManualCountOutcome>
}

const MESSAGES = SOURCES_MESSAGES.manualCount

function isIsoDateString(value: string): value is ISODateString {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

/** Today as `YYYY-MM-DD` (UTC), the latest day a count can have been made. */
function toTodayIsoDate(): ISODateString {
  const today = new Date().toISOString().slice(0, 10)
  if (!isIsoDateString(today)) {
    throw new Error(`Unexpected ISO date: ${today}`)
  }
  return today
}

/** `YYYY-MM-DD` as the epoch ms of that day at midnight UTC. */
function toEpochMsFromIsoDate(isoDate: ISODateString) {
  return Date.parse(`${isoDate}T00:00:00Z`)
}

/** `YYYY-MM-DD` as the owner writes a day, `GG/MM/AAAA`. */
function formatItalianDay(isoDate: ISODateString) {
  return isoDate.split('-').reverse().join('/')
}

function CountFields({
  count,
  today,
  onValueChange,
  onCountedOnChange,
  onEvidenceChange,
}: {
  count: { value: number | null; countedOn: ISODateString; evidence: string }
  today: ISODateString
  onValueChange: (value: number | null) => void
  onCountedOnChange: (countedOn: ISODateString) => void
  onEvidenceChange: (evidence: string) => void
}) {
  return (
    <>
      <NumberInput
        label={MESSAGES.value}
        value={count.value}
        onChange={onValueChange}
        ref={markRequired}
      />
      <InternationalizationProvider locale="it">
        <DateInput
          label={MESSAGES.countedOn}
          description={MESSAGES.countedOnHint}
          format={formatItalianDay}
          value={count.countedOn}
          max={today}
          onChange={(isoDate) => {
            onCountedOnChange(isoDate ?? today)
          }}
          ref={markRequired}
        />
      </InternationalizationProvider>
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

/** Fonti, a manual source: records a new count with its evidence (ADR 0004). */
export function ManualCountPanel({
  row,
  onClose,
  onRecordManualCount,
}: ManualCountPanelProps) {
  const today = toTodayIsoDate()
  const [value, setValue] = useState<number | null>(null)
  const [countedOn, setCountedOn] = useState(today)
  const [evidence, setEvidence] = useState('')
  const [problems, setProblems] = useState<Problem[]>([])
  const [hasFailed, setHasFailed] = useState(false)
  const view = toSourceRowViewFromRow(row)

  const submitCount = async () => {
    setHasFailed(false)
    if (value === null) {
      setProblems([{ kind: 'invalid-value' }])
      return
    }
    try {
      const outcome = await onRecordManualCount({
        key: row.key,
        value,
        countedAt: toEpochMsFromIsoDate(countedOn),
        evidence,
      })
      if (outcome.kind === 'recorded') {
        onClose()
        return
      }
      setProblems(outcome.problems)
    } catch {
      setHasFailed(true)
    }
  }
  const errors = [
    ...(hasFailed ? [MESSAGES.failed] : []),
    ...problems.map((problem) => MESSAGES.problems[problem.kind]),
  ]

  return (
    <CmsPanel
      isOpen
      itemKey={row.key}
      title={view.value}
      description={MESSAGES.subtitle(row.label)}
      badge={
        <Token
          label={view.status.badge}
          color={SOURCE_BADGE_COLORS[view.status.tone]}
        />
      }
      onClose={onClose}
      footer={
        <>
          <Button size="lg" label={MESSAGES.cancel} onClick={onClose} />
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            label={MESSAGES.submit}
            clickAction={submitCount}
          />
        </>
      }
    >
      {errors.map((error) => (
        <CmsNotice key={error} tone="err" lead={error} />
      ))}
      <CmsNotice
        tone={row.status.kind === 'expired' ? 'warn' : 'info'}
        icon="clock"
        isTopAligned
        lead={MESSAGES.expiryLead}
      >
        {MESSAGES.expiryHint}
      </CmsNotice>
      <CountFields
        count={{ value, countedOn, evidence }}
        today={today}
        onValueChange={setValue}
        onCountedOnChange={setCountedOn}
        onEvidenceChange={setEvidence}
      />
      <SourceFacts
        facts={[
          {
            term: SOURCES_MESSAGES.detail.reference,
            value: SOURCES_MESSAGES.reference(row.key),
            isCode: true,
          },
        ]}
      />
    </CmsPanel>
  )
}
