import { Button } from '@astryxdesign/core/Button'
import { Token } from '@astryxdesign/core/Token'
import type { FunctionArgs, FunctionReturnType } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { isCountTyped } from './count-draft'
import {
  type CountDraft,
  CountFields,
  toEpochMsFromIsoDate,
  toTodayIsoDate,
} from './count-fields'
import { RefusalNotices } from './refusal-notices'
import { SourceFacts } from './source-facts'
import { SOURCE_BADGE_COLORS } from './source-panel'
import { SOURCES_MESSAGES } from './sources-messages'
import {
  formatCmsDate,
  type SourceRow,
  toSourceRowViewFromRow,
} from './to-source-row-view'
import { useAskedDiscard } from './use-asked-discard'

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
  /** What was typed before the panel last closed. */
  keptCount?: CountDraft | undefined
  onKeepCount?: (count: CountDraft | undefined) => void
  onClose: () => void
  onRecordManualCount: (count: ManualCount) => Promise<ManualCountOutcome>
}

const MESSAGES = SOURCES_MESSAGES.manualCount

/** The count the figure comes from now, in full: the row cuts it. */
function toLastCountFacts({ verifiedAt, evidence }: SourceRow) {
  return verifiedAt === null || evidence === null
    ? []
    : [
        { term: MESSAGES.lastCountedOn, value: formatCmsDate(verifiedAt) },
        { term: MESSAGES.lastEvidence, value: evidence },
      ]
}

function ExpiryNotice({ isExpired }: { isExpired: boolean }) {
  return (
    <CmsNotice
      tone={isExpired ? 'warn' : 'info'}
      icon="clock"
      isTopAligned
      lead={MESSAGES.expiryLead}
    >
      {MESSAGES.expiryHint}
    </CmsNotice>
  )
}

/** The count being written, reported so that it outlives the panel. */
function useCount(
  kept: CountDraft | undefined,
  onKeep: ((count: CountDraft) => void) | undefined,
) {
  const [count, setCount] = useState<CountDraft>(
    () => kept ?? { value: null, countedOn: toTodayIsoDate(), evidence: '' },
  )
  const edit = (change: Partial<CountDraft>) => {
    const next = { ...count, ...change }
    setCount(next)
    onKeep?.(next)
  }
  return [count, edit] as const
}

/** The fields holding text they reject, and what to say of each. */
function useWrongFields() {
  const [isValueWrong, setIsValueWrong] = useState(false)
  const [isDayWrong, setIsDayWrong] = useState(false)
  const wrongFields = [
    ...(isValueWrong ? [MESSAGES.wrongValue] : []),
    ...(isDayWrong ? [MESSAGES.wrongDay] : []),
  ]
  return { wrongFields, setIsValueWrong, setIsDayWrong }
}

function CountActions({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void
  onSubmit: () => Promise<void>
}) {
  return (
    <>
      <Button size="lg" label={MESSAGES.cancel} onClick={onCancel} />
      <Button
        size="lg"
        variant="primary"
        className="flex-1"
        label={MESSAGES.submit}
        clickAction={onSubmit}
      />
    </>
  )
}

/** The question before dropping a count, worded with or without its proof. */
function toCountDiscardCopy(evidence: string) {
  const { withEvidence, withoutEvidence } = MESSAGES.discard
  return {
    ...MESSAGES.discard,
    description: evidence === '' ? withoutEvidence : withEvidence,
  }
}

/** Fonti, a manual source: records a new count with its evidence (ADR 0004). */
export function ManualCountPanel({
  row,
  keptCount,
  onKeepCount,
  onClose,
  onRecordManualCount,
}: ManualCountPanelProps) {
  const today = toTodayIsoDate()
  const [count, edit] = useCount(keptCount, onKeepCount)
  const { value, countedOn, evidence } = count
  const { discard, cancel, question } = useAskedDiscard({
    isTyped: isCountTyped(count, today),
    copy: toCountDiscardCopy(evidence),
    onKeep: onKeepCount,
    onClose,
  })
  const [problems, setProblems] = useState<Problem[]>([])
  const [hasFailed, setHasFailed] = useState(false)
  const view = toSourceRowViewFromRow(row)
  const { wrongFields, setIsValueWrong, setIsDayWrong } = useWrongFields()

  const submitCount = async () => {
    setHasFailed(false)
    // A rejected text leaves the last value it accepted: not what shows.
    if (wrongFields.length > 0) {
      return
    }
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
        discard()
        return
      }
      setProblems(outcome.problems)
    } catch {
      setHasFailed(true)
    }
  }
  const errors = [
    ...wrongFields,
    ...(hasFailed ? [MESSAGES.failed] : []),
    ...problems.map((problem) => MESSAGES.problems[problem.kind]),
  ]

  return (
    <CmsPanel
      isOpen
      itemKey={row.key}
      title={view.title}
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
          <CountActions onCancel={cancel} onSubmit={submitCount} />
          {question}
        </>
      }
    >
      <RefusalNotices reasons={errors} />
      <ExpiryNotice isExpired={row.status.kind === 'expired'} />
      <CountFields
        count={count}
        today={today}
        onValueChange={(next) => {
          edit({ value: next })
        }}
        onCountedOnChange={(next) => {
          edit({ countedOn: next })
        }}
        onEvidenceChange={(next) => {
          edit({ evidence: next })
        }}
        onValueError={setIsValueWrong}
        onCountedOnError={setIsDayWrong}
      />
      <SourceFacts
        facts={[
          ...toLastCountFacts(row),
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
