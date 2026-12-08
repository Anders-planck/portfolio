// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { RejectForm } from './ai-reject-form'

afterEach(cleanup)

function isDisabled(button: HTMLElement) {
  return (
    button.hasAttribute('disabled') ||
    button.getAttribute('aria-disabled') === 'true'
  )
}

test('a rejection cannot be confirmed without a reason, and keeping goes back', async () => {
  const onConfirm = vi.fn(() => Promise.resolve())
  const onKeep = vi.fn()
  render(<RejectForm onConfirm={onConfirm} onKeep={onKeep} />)
  const confirm = screen.getByRole('button', { name: 'Conferma il rifiuto' })

  expect(isDisabled(confirm)).toBe(true)
  fireEvent.change(screen.getByLabelText('Perché la rifiuti?'), {
    target: { value: '  Troppo lungo ' },
  })
  fireEvent.click(confirm)
  await waitFor(() => {
    expect(onConfirm).toHaveBeenCalledWith('  Troppo lungo ')
  })
  fireEvent.click(screen.getByRole('button', { name: 'Tienila' }))
  expect(onKeep).toHaveBeenCalled()
})
