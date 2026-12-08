// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { GlossaryForm } from './glossary-form'
import type { GlossarySaveOutcome } from './translations-types'

afterEach(cleanup)

function renderForm(outcome: GlossarySaveOutcome) {
  const onSave = vi.fn(() => Promise.resolve(outcome))
  render(<GlossaryForm onSave={onSave} />)
  return onSave
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi al glossario' }))
}

test.each([
  ['empty-term', 'Scrivi il termine.'],
  ['too-long', 'Un termine o una traduzione è troppo lungo.'],
  ['reserved-term', 'Questo testo non può stare nel glossario.'],
  ['limit-reached', 'Hai raggiunto il numero massimo di termini.'],
] as const)('a term refused as %s says why', async (reason, message) => {
  renderForm({ kind: 'refused', reason })

  submit()

  expect(await screen.findByText(message)).toBeDefined()
})

test('a saved term empties the field', async () => {
  renderForm({ kind: 'saved' })
  const field = screen.getByLabelText(/Termine/)

  fireEvent.change(field, { target: { value: 'commit' } })
  submit()

  expect(await screen.findByText('Termine salvato.')).toBeDefined()
  expect(field.getAttribute('value') ?? '').toBe('')
})
