// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { NoteConflictNotice } from './note-conflict-notice'

afterEach(cleanup)

test('the notice says when and what the other tab wrote, and offers both texts', () => {
  const onKeepMine = vi.fn()
  const onTakeTheirs = vi.fn()
  render(
    <NoteConflictNotice
      conflict={{
        field: 'title',
        text: 'Il titolo dell’altra scheda',
        changedAt: new Date(2026, 11, 22, 9, 5).getTime(),
      }}
      onKeepMine={onKeepMine}
      onTakeTheirs={onTakeTheirs}
    />,
  )

  expect(screen.getAllByRole('status')[0]?.textContent).toContain(
    'Il titolo è cambiato in un’altra scheda alle 09:05. Lì dice: «Il titolo dell’altra scheda»',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Tieni il mio' }))
  fireEvent.click(screen.getByRole('button', { name: 'Prendi l’altro' }))
  expect(onKeepMine).toHaveBeenCalledOnce()
  expect(onTakeTheirs).toHaveBeenCalledOnce()
})
