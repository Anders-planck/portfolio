import { Button } from '@astryxdesign/core/Button'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { Heading } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { FunctionReturnType } from 'convex/server'
import { useRef, useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { markRequired } from './mark-required'
import { RefusalNotices } from './refusal-notices'
import { SourceFacts } from './source-facts'
import { SourceKindFields } from './source-kind-fields'
import { SOURCES_MESSAGES } from './sources-messages'
import {
  type Cadence,
  EMPTY_NEW_SOURCE_FORM,
  isFormFilled,
  type MetricDefinition,
  type NewSourceForm,
  type SourceKind,
  toMetricDefinitionFromForm,
} from './to-metric-definition-from-form'
import { useAskedDiscard } from './use-asked-discard'
import {
  FIELD_PROBLEMS,
  type FieldInputs,
  FIELDS,
  isFieldProblem,
  WhatItCounts,
} from './what-it-counts'

type CreateOutcome = FunctionReturnType<typeof api.metrics.createMetric>
type Problem = Extract<CreateOutcome, { kind: 'rejected' }>['problems'][number]

export interface NewSourcePanelProps {
  /** What was typed before the panel last closed. */
  keptForm?: NewSourceForm | undefined
  onKeepForm?: (form: NewSourceForm | undefined) => void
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

/** How often an automatic source is read. */
function CadenceField({
  value,
  onEdit,
}: {
  value: Cadence
  onEdit: (edit: Partial<NewSourceForm>) => void
}) {
  return (
    <Selector
      label={MESSAGES.cadence}
      options={CADENCE_OPTIONS}
      value={value}
      onChange={(cadence) => {
        if (isCadence(cadence)) {
          onEdit({ cadence })
        }
      }}
    />
  )
}

/** What the other kinds of source would ask, so the choice is not a guess. */
function OtherKinds({ chosen }: { chosen: SourceKind }) {
  return (
    <CmsBox>
      <VStack className="w-full gap-3">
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
    </CmsBox>
  )
}

/** Fonti "Nuova fonte": defines a metric and where it comes from. */
export function NewSourcePanel({
  keptForm,
  onKeepForm,
  onClose,
  onCreateMetric,
}: NewSourcePanelProps) {
  const [form, setForm] = useState(keptForm ?? EMPTY_NEW_SOURCE_FORM)
  const [problems, setProblems] = useState<Problem[]>([])
  const [hasFailed, setHasFailed] = useState(false)
  const inputs = useRef<FieldInputs>({ label: null, unit: null })
  const editForm = (edit: Partial<NewSourceForm>) => {
    const next = { ...form, ...edit }
    setForm(next)
    onKeepForm?.(next)
  }
  const { discard, cancel, question } = useAskedDiscard({
    isTyped: isFormFilled(form),
    copy: MESSAGES.discard,
    onKeep: onKeepForm,
    onClose,
  })

  const submitSource = async () => {
    setHasFailed(false)
    try {
      const outcome = await onCreateMetric(toMetricDefinitionFromForm(form))
      if (outcome.kind === 'created') {
        discard()
        return
      }
      setProblems(outcome.problems)
      const kinds = outcome.problems.map(({ kind }) => kind)
      // The first field refused takes the focus, as the boards draw it.
      const first = FIELDS.find((field) =>
        kinds.includes(FIELD_PROBLEMS[field]),
      )
      if (first !== undefined) {
        inputs.current[first]?.focus()
      }
    } catch {
      setHasFailed(true)
    }
  }

  const errors = [
    ...(hasFailed ? [MESSAGES.failed] : []),
    ...problems.filter(({ kind }) => !isFieldProblem(kind)).map(toProblemText),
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
          <Button size="lg" label={MESSAGES.cancel} onClick={cancel} />
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            label={MESSAGES.submit}
            clickAction={submitSource}
          />
          {question}
        </>
      }
    >
      <RefusalNotices reasons={errors} />
      <WhatItCounts
        form={form}
        refused={problems.map(({ kind }) => kind)}
        inputs={inputs.current}
        onEdit={editForm}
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
        <CadenceField value={form.cadence} onEdit={editForm} />
      )}
      <OtherKinds chosen={form.kind} />
    </CmsPanel>
  )
}
