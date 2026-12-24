// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ConfirmDialog, type DialogProblem } from './confirm-dialog'

afterEach(cleanup)

function renderDialog(overrides: { error?: DialogProblem | null } = {}) {
  const onConfirm = vi.fn(() => Promise.resolve())
  const onClose = vi.fn()
  render(
    <ConfirmDialog
      title="Sicuro?"
      description="Succede questo."
      confirmLabel="Procedi"
      cancelLabel="Annulla"
      onConfirm={onConfirm}
      onClose={onClose}
      {...overrides}
    >
      <p>Dettagli</p>
    </ConfirmDialog>,
  )
  return { onConfirm, onClose }
}

test('the dialog says what will happen and what it touches', () => {
  renderDialog()

  expect(screen.getByText('Sicuro?')).toBeDefined()
  expect(screen.getByText('Succede questo.')).toBeDefined()
  expect(screen.getByText('Dettagli')).toBeDefined()
})

test('confirming runs the action and cancelling only closes', () => {
  const { onConfirm, onClose } = renderDialog()

  fireEvent.click(screen.getByRole('button', { name: 'Procedi' }))
  expect(onConfirm).toHaveBeenCalledTimes(1)

  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('a problem is said above the details', () => {
  renderDialog({ error: { lead: 'Non riuscito:', text: 'riprova.' } })

  expect(screen.getByRole('alert').textContent).toBe('Non riuscito: riprova.')
})
