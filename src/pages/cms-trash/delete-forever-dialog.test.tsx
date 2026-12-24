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

  expect(
    await screen.findByText('Non riesco a eliminarlo: riprova.'),
  ).toBeDefined()
  expect(onDeleted).not.toHaveBeenCalled()
})

test('a media used again stays in the Cestino and says so', async () => {
  const onDeleted = renderDialog(() =>
    Promise.resolve({ kind: 'in-use' as const }),
  )

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina per sempre' }),
  )

  expect(
    await screen.findByText(
      'È usata da qualche parte: toglila da lì prima di eliminarla.',
    ),
  ).toBeDefined()
  expect(onDeleted).not.toHaveBeenCalled()
})

test('a media a release in Cronologia shows stays in the Cestino and says so', async () => {
  const onDeleted = renderDialog(() =>
    Promise.resolve({ kind: 'in-history' as const }),
  )

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina per sempre' }),
  )

  expect(
    await screen.findByText(
      'Una pubblicazione in Cronologia la mostra: resta finché «Torna qui» può riportarla.',
    ),
  ).toBeDefined()
  expect(onDeleted).not.toHaveBeenCalled()
})
