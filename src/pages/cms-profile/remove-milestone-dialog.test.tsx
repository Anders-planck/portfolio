// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { RemoveMilestoneDialog } from './remove-milestone-dialog'

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

runWithoutWebAnimations()
beforeEach(() => {
  mutation.mockReset()
})
afterEach(cleanup)

function renderDialog(isLive: boolean, onRemoved = vi.fn()) {
  renderAtPath(
    <RemoveMilestoneDialog
      milestoneKey="madisoft"
      name="Software Engineer"
      isLive={isLive}
      onClose={vi.fn()}
      onRemoved={onRemoved}
    />,
    '/cms/profilo',
  )
  return onRemoved
}

test('deleting asks first, then moves the step to the Cestino', async () => {
  mutation.mockResolvedValue({ kind: 'deleted' })
  const onRemoved = renderDialog(false)

  expect(
    await screen.findByRole('heading', {
      name: 'Eliminare la tappa Software Engineer?',
    }),
  ).toBeDefined()
  expect(
    screen.getByText(
      'La tappa va nel Cestino con tutte le sue lingue: da lì puoi ripristinarla.',
    ),
  ).toBeDefined()
  expect(screen.queryByText(/È pubblicata/)).toBeNull()
  expect(mutation).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Elimina la tappa' }))

  await waitFor(() => {
    expect(onRemoved).toHaveBeenCalled()
  })
  expect(mutation).toHaveBeenCalledWith({ key: 'madisoft' })
})

test('a published step says it leaves the site with the next publish', async () => {
  renderDialog(true)

  expect(
    await screen.findByText(
      'È pubblicata: esce dal sito con la prossima pubblicazione.',
    ),
  ).toBeDefined()
})

test('a failed delete stays in the dialog and says so', async () => {
  mutation.mockRejectedValue(new Error('offline'))
  const onRemoved = renderDialog(false)

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina la tappa' }),
  )

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Eliminazione non riuscita: riprova.',
  )
  expect(onRemoved).not.toHaveBeenCalled()
})
