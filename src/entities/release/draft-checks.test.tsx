// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { DraftChecks } from './draft-checks'

afterEach(cleanup)

const FINDING = {
  field: 'slug',
  locale: null,
  message: 'diagnostic',
  collection: 'note' as const,
  key: 'note-a',
}

const FIELD_LABELS: Readonly<Record<string, string>> = { slug: 'Slug' }

function toFieldLabel(field: string) {
  return FIELD_LABELS[field] ?? field
}

test('blocking and warning findings are worded, with field and language', () => {
  render(
    <DraftChecks
      findings={[
        { ...FINDING, rule: 'note-slug-taken', severity: 'block' },
        { ...FINDING, rule: 'some-new-rule', severity: 'warn', locale: 'de' },
      ]}
      passedLabel="Tutto a posto"
      toFieldLabel={toFieldLabel}
    />,
  )

  expect(screen.getByText('Un’altra nota usa già questo slug.')).toBeDefined()
  expect(screen.getByText('Slug · tutte le lingue')).toBeDefined()
  expect(screen.getByText('Regola non rispettata: some-new-rule')).toBeDefined()
  expect(screen.getByText('Slug · tedesco')).toBeDefined()
})

test('a reserved term is reported by field and language only', () => {
  render(
    <DraftChecks
      findings={[
        { ...FINDING, rule: 'reserved-term', severity: 'block', locale: 'it' },
      ]}
      passedLabel="Tutto a posto"
      toFieldLabel={toFieldLabel}
    />,
  )

  expect(
    screen.getByText('Qui c’è un termine riservato: riscrivi il testo senza.'),
  ).toBeDefined()
  expect(screen.getByText('Slug · italiano')).toBeDefined()
})

test('a draft that breaks no rule says it can be published', () => {
  render(
    <DraftChecks
      findings={[]}
      passedLabel="Tutto a posto"
      toFieldLabel={toFieldLabel}
    />,
  )

  expect(screen.getByText('Tutto a posto')).toBeDefined()
})
