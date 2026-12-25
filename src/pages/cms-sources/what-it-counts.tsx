import { TextInput } from '@astryxdesign/core/TextInput'

import { FieldHint } from '../../shared/ui/field-hint'
import { markRequired } from './mark-required'
import { SOURCES_MESSAGES } from './sources-messages'
import type { NewSourceForm } from './to-metric-definition-from-form'

const MESSAGES = SOURCES_MESSAGES.newSourceDialog

/** Refusals said under their own field (the boards), not in the box above. */
export const FIELD_PROBLEMS = {
  label: 'empty-label',
  unit: 'empty-unit',
} as const

export const isFieldProblem = (kind: string) =>
  Object.values<string>(FIELD_PROBLEMS).includes(kind)

type Field = keyof typeof FIELD_PROBLEMS
export const FIELDS: Field[] = ['label', 'unit']
export type FieldInputs = Record<Field, HTMLInputElement | null>

/** «Cosa misura» and «Unità», each with its refusal under it. */
export function WhatItCounts({
  form,
  refused,
  inputs,
  onEdit,
}: {
  form: NewSourceForm
  /** The kinds of refusal the last «Crea fonte» got. */
  refused: string[]
  inputs: FieldInputs
  onEdit: (edit: Partial<NewSourceForm>) => void
}) {
  /** A field's refusal, until the field is written again. */
  const toError = (field: Field) =>
    refused.includes(FIELD_PROBLEMS[field]) && form[field].trim() === ''
      ? MESSAGES.problems[FIELD_PROBLEMS[field]]
      : null
  const labelError = toError('label')
  const unitError = toError('unit')
  return (
    <>
      <FieldHint hint={labelError} isError>
        {(hintId) => (
          <TextInput
            label={MESSAGES.label}
            value={form.label}
            aria-describedby={hintId}
            // Invalid, and red: the message is the hint under it.
            {...(labelError !== null && { status: { type: 'error' } })}
            onChange={(label) => {
              onEdit({ label })
            }}
            ref={(element) => {
              markRequired(element)
              inputs.label = element
            }}
          />
        )}
      </FieldHint>
      <FieldHint hint={unitError} isError>
        {(hintId) => (
          <TextInput
            label={MESSAGES.unit}
            // One message under a field: the error takes the help's place.
            {...(unitError === null
              ? { description: MESSAGES.unitHint }
              : { status: { type: 'error' } })}
            value={form.unit}
            aria-describedby={hintId}
            onChange={(unit) => {
              onEdit({ unit })
            }}
            ref={(element) => {
              markRequired(element)
              inputs.unit = element
            }}
          />
        )}
      </FieldHint>
    </>
  )
}
