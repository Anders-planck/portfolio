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

function renderDialog(onRemoved = vi.fn()) {
  renderAtPath(
    <RemoveProjectDialog
      projectKey="sdk"
      title="SDK"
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

test.each([
  ['live', /già pubblicato: non si elimina/],
  ['linked', /collegato da una nota/],
])('a %s project is refused with the reason', async (kind, reason) => {
  mutation.mockResolvedValue({ kind })
  const onRemoved = renderDialog()

  await confirm()

  expect(await screen.findByText(reason)).toBeDefined()
  expect(onRemoved).not.toHaveBeenCalled()
})
