// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { RemoveMediaDialog } from './remove-media-dialog'

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

runWithoutWebAnimations()
beforeEach(() => {
  mutation.mockReset()
})
afterEach(cleanup)

function renderDialog(onRemoved = vi.fn()) {
  renderAtPath(
    <RemoveMediaDialog
      mediaId={'media-og' as Id<'media'>}
      fileName="og-review-agenti.png"
      onClose={vi.fn()}
      onRemoved={onRemoved}
    />,
    '/cms/media',
  )
  return onRemoved
}

test('deleting asks first, then moves the file to the Cestino', async () => {
  mutation.mockResolvedValue({ kind: 'deleted' })
  const onRemoved = renderDialog()

  expect(
    await screen.findByRole('heading', {
      name: 'Eliminare og-review-agenti.png?',
    }),
  ).toBeDefined()
  expect(
    screen.getByText(
      'Il file va nel Cestino con i suoi testi alternativi: da lì puoi ripristinarlo.',
    ),
  ).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Elimina il file' }))

  await waitFor(() => {
    expect(onRemoved).toHaveBeenCalled()
  })
  expect(mutation).toHaveBeenCalledWith({ mediaId: 'media-og' })
})

test('a media used since the panel opened stays, the dialog says where, and the button goes off', async () => {
  mutation.mockResolvedValue({ kind: 'in-use', places: 2 })
  const onRemoved = renderDialog()

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina il file' }),
  )

  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toBe(
    'Nel frattempo è stata usata in 2 posti: toglila da lì prima di eliminarla.',
  )
  expect(
    screen
      .getByRole('button', { name: 'Elimina il file' })
      .getAttribute('aria-disabled'),
  ).toBe('true')
  expect(onRemoved).not.toHaveBeenCalled()
})

test('one place is said in the singular', async () => {
  mutation.mockResolvedValue({ kind: 'in-use', places: 1 })
  renderDialog()

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina il file' }),
  )

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Nel frattempo è stata usata in 1 posto: toglila da lì prima di eliminarla.',
  )
})

test('a failed delete says to try again', async () => {
  mutation.mockRejectedValue(new Error('offline'))
  renderDialog()

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina il file' }),
  )

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Eliminazione non riuscita: riprova.',
  )
})
