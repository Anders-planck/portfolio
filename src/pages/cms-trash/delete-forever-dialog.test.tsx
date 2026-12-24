// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import {
  DeleteForeverDialog,
  type DeleteForeverOutcome,
} from './delete-forever-dialog'

runWithoutWebAnimations()
afterEach(cleanup)

function renderDialog(onDelete: () => Promise<DeleteForeverOutcome>) {
  const onDeleted = vi.fn()
  renderAtPath(
    <DeleteForeverDialog
      title="Stage"
      onDelete={onDelete}
      onClose={vi.fn()}
      onDeleted={onDeleted}
    />,
    '/cms/cestino',
  )
  return onDeleted
}

test('confirming deletes, then lets the page move on', async () => {
  const onDelete = vi.fn(() => Promise.resolve({ kind: 'deleted' as const }))
  const onDeleted = renderDialog(onDelete)

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina per sempre' }),
  )

  await waitFor(() => {
    expect(onDeleted).toHaveBeenCalled()
  })
  expect(onDelete).toHaveBeenCalled()
})

test('a failed delete stays in the dialog and says so', async () => {
  const onDeleted = renderDialog(() => Promise.reject(new Error('offline')))

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina per sempre' }),
  )

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Eliminazione non riuscita: riprova.',
  )
  expect(onDeleted).not.toHaveBeenCalled()
})

test('a media used again stays in the Cestino, says where, and the button goes off', async () => {
  const onDeleted = renderDialog(() =>
    Promise.resolve({ kind: 'in-use' as const, places: 1 }),
  )

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina per sempre' }),
  )

  expect((await screen.findByRole('alert')).textContent).toBe(
    'È di nuovo usata in 1 posto: toglila da lì prima di eliminarla per sempre.',
  )
  expect(
    screen
      .getByRole('button', { name: 'Elimina per sempre' })
      .getAttribute('aria-disabled'),
  ).toBe('true')
  expect(onDeleted).not.toHaveBeenCalled()
})

test('a media a release in Cronologia shows stays in the Cestino and says so', async () => {
  const onDeleted = renderDialog(() =>
    Promise.resolve({ kind: 'in-history' as const }),
  )

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina per sempre' }),
  )

  expect((await screen.findByRole('alert')).textContent).toBe(
    'La mostra una pubblicazione in Cronologia: resta finché puoi tornarci.',
  )
  expect(
    screen
      .getByRole('button', { name: 'Elimina per sempre' })
      .getAttribute('aria-disabled'),
  ).toBe('true')
  expect(onDeleted).not.toHaveBeenCalled()
})
