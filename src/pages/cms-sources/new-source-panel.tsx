import { Button } from '@astryxdesign/core/Button'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { Heading } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { markRequired } from './mark-required'
import { SourceFacts } from './source-facts'
import { SourceKindFields } from './source-kind-fields'
import { SOURCES_MESSAGES } from './sources-messages'
import {
  type Cadence,
  EMPTY_NEW_SOURCE_FORM,
  type MetricDefinition,
  type NewSourceForm,
  type SourceKind,
  toMetricDefinitionFromForm,
} from './to-metric-definition-from-form'

type CreateOutcome = FunctionReturnType<typeof api.metrics.createMetric>
type Problem = Extract<CreateOutcome, { kind: 'rejected' }>['problems'][number]

export interface NewSourcePanelProps {
  onClose: () => void
  onCreateMetric: (definition: MetricDefinition) => Promise<CreateOutcome>
}

const MESSAGES = SOURCES_MESSAGES.newSourceDialog

const KIND_OPTIONS = (
  ['npm', 'github-commits', 'github-search', 'manual'] as const
).map((kind) => ({ value: kind, label: MESSAGES.kinds[kind] }))

const CADENCE_OPTIONS = (['daily', 'weekly'] as const).map((cadence) => ({
  value: cadence,
  label: SOURCES_MESSAGES.cadences[cadence],
}))

function isSourceKind(value: string | null): value is SourceKind {
  return KIND_OPTIONS.some((option) => option.value === value)
}

function isCadence(value: string | null): value is Cadence {
  return CADENCE_OPTIONS.some((option) => option.value === value)
}

function toProblemText(problem: Problem) {
  return problem.kind === 'invalid-repo'
    ? MESSAGES.problems['invalid-repo'](problem.repo)
    : MESSAGES.problems[problem.kind]
}

/** What the other kinds of source would ask, so the choice is not a guess. */
function OtherKinds({ chosen }: { chosen: SourceKind }) {
  return (
    <VStack as="section" className="bg-muted gap-3 rounded-lg p-4">
      <Heading level={3}>{MESSAGES.othersTitle}</Heading>
      <SourceFacts
        isNarrow
        facts={KIND_OPTIONS.filter(({ value }) => value !== chosen).map(
          ({ value }) => ({
            term: MESSAGES.others[value][0],
            value: MESSAGES.others[value][1],
          }),
        )}
      />
    </VStack>
  )
}

/** Fonti "Nuova fonte": defines a metric and where it comes from. */
export function NewSourcePanel({
  onClose,
  onCreateMetric,
}: NewSourcePanelProps) {
  const [form, setForm] = useState(EMPTY_NEW_SOURCE_FORM)
  const [problems, setProblems] = useState<Problem[]>([])
  const [hasFailed, setHasFailed] = useState(false)
  const editForm = (edit: Partial<NewSourceForm>) => {
    setForm((current) => ({ ...current, ...edit }))
  }

  const submitSource = async () => {
    setHasFailed(false)
    try {
      const outcome = await onCreateMetric(toMetricDefinitionFromForm(form))
      if (outcome.kind === 'created') {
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
    ...problems.map(toProblemText),
  ]

  return (
    <CmsPanel
      isOpen
      itemKey="new-source"
      title={MESSAGES.title}
      description={MESSAGES.description}
      onClose={onClose}
      footer={
        <>
          <Button size="lg" label={MESSAGES.cancel} onClick={onClose} />
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            label={MESSAGES.submit}
            clickAction={submitSource}
          />
        </>
      }
    >
      {errors.map((error) => (
        <CmsNotice key={error} tone="err" lead={error} />
      ))}
      <TextInput
        label={MESSAGES.label}
        value={form.label}
        onChange={(label) => {
          editForm({ label })
        }}
        ref={markRequired}
      />
      <TextInput
        label={MESSAGES.key}
        description={MESSAGES.keyHint}
        value={form.key}
        onChange={(key) => {
          editForm({ key })
        }}
        ref={markRequired}
      />
      <Selector
        label={MESSAGES.kind}
        options={KIND_OPTIONS}
        value={form.kind}
        onChange={(kind) => {
          if (isSourceKind(kind)) {
            editForm({ kind })
          }
        }}
      />
      <SourceKindFields form={form} onEdit={editForm} />
      {form.kind !== 'manual' && (
        <Selector
          label={MESSAGES.cadence}
          options={CADENCE_OPTIONS}
          value={form.cadence}
          onChange={(cadence) => {
            if (isCadence(cadence)) {
              editForm({ cadence })
            }
          }}
        />
      )}
      <OtherKinds chosen={form.kind} />
    </CmsPanel>
  )
}
