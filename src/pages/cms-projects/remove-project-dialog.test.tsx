// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { RemoveProjectDialog } from './remove-project-dialog'

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

runWithoutWebAnimations()
beforeEach(() => {
  mutation.mockReset()
})
afterEach(cleanup)

function renderDialog(onRemoved = vi.fn(), isLive = false) {
  renderAtPath(
    <RemoveProjectDialog
      projectKey="sdk"
      title="SDK"
      isLive={isLive}
      onClose={vi.fn()}
      onRemoved={onRemoved}
    />,
    '/cms/progetti',
  )
  return onRemoved
}

async function confirm() {
  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina il progetto' }),
  )
}

test('deleting asks first, then removes the project', async () => {
  mutation.mockResolvedValue({ kind: 'deleted' })
  const onRemoved = renderDialog()

  expect(mutation).not.toHaveBeenCalled()
  await confirm()

  await waitFor(() => {
    expect(onRemoved).toHaveBeenCalled()
  })
  expect(mutation).toHaveBeenCalledWith({ key: 'sdk' })
})

test('a draft says it goes to the Cestino', async () => {
  renderDialog()

  expect(
    await screen.findByText(
      'La bozza va nel Cestino con tutte le sue lingue: da lì puoi ripristinarla.',
    ),
  ).toBeDefined()
  expect(screen.queryByText(/È pubblicato/)).toBeNull()
})

test('a published project says it leaves the site with the next publish', async () => {
  renderDialog(vi.fn(), true)

  expect(
    await screen.findByText(
      'Il progetto va nel Cestino con tutte le sue lingue: da lì puoi ripristinarlo.',
    ),
  ).toBeDefined()
  expect(
    screen.getByText(
      'È pubblicato: esce dal sito con la prossima pubblicazione. Se vuoi solo toglierlo da Lavori, nascondilo.',
    ),
  ).toBeDefined()
})

test('a project a note links is refused with the reason', async () => {
  mutation.mockResolvedValue({ kind: 'linked' })
  const onRemoved = renderDialog()

  await confirm()

  expect(await screen.findByText(/collegato da una nota/)).toBeDefined()
  expect(onRemoved).not.toHaveBeenCalled()
})

test('a failed delete stays in the dialog and says so, its first words in bold', async () => {
  mutation.mockRejectedValue(new Error('offline'))
  const onRemoved = renderDialog()

  await confirm()

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Eliminazione non riuscita: riprova.',
  )
  // The lead is its own words, as in the other deletes.
  expect(screen.getByText('Eliminazione non riuscita:')).toBeDefined()
  expect(onRemoved).not.toHaveBeenCalled()
})
