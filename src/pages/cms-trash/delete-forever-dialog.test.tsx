// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { DeleteForeverDialog } from './delete-forever-dialog'

runWithoutWebAnimations()
afterEach(cleanup)

function renderDialog(onDelete: () => Promise<void>) {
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
  const onDelete = vi.fn(() => Promise.resolve())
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
