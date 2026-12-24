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

test('a media used since the panel opened stays, and the dialog says so', async () => {
  mutation.mockResolvedValue({ kind: 'in-use' })
  const onRemoved = renderDialog()

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina il file' }),
  )

  expect(
    await screen.findByText(
      'È usata da qualche parte: toglila da lì prima di eliminarla.',
    ),
  ).toBeDefined()
  expect(onRemoved).not.toHaveBeenCalled()
})
