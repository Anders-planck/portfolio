// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { PROJECT_ROWS } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectRowActions } from './project-row-actions'

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

beforeEach(() => {
  mutation.mockReset()
  mutation.mockResolvedValue(null)
})
afterEach(cleanup)

const [FIRST, SECOND] = PROJECT_ROWS

function renderActions(rowIndex: number, isReorderEnabled = true) {
  const row = PROJECT_ROWS[rowIndex]
  if (row === undefined) {
    throw new Error('No such fixture row')
  }
  return renderAtPath(
    <ProjectRowActions
      row={row}
      rows={PROJECT_ROWS}
      isReorderEnabled={isReorderEnabled}
    />,
    '/cms/progetti',
  )
}

test('moving a project down asks the server to move that project down', async () => {
  renderActions(0)

  fireEvent.click(
    await screen.findByRole('button', { name: 'Sposta giù SDK e-receipts' }),
  )

  await waitFor(() => {
    expect(mutation).toHaveBeenCalledWith({
      key: 'sdk',
      direction: 'down',
    })
  })
  expect(FIRST?.key).toBe('sdk')
  expect(SECOND?.key).toBe('madisoft')
})

test('moving a project up asks the server to move that project up', async () => {
  renderActions(1)

  fireEvent.click(
    await screen.findByRole('button', { name: 'Sposta su Gestionale' }),
  )

  await waitFor(() => {
    expect(mutation).toHaveBeenCalledWith({ key: 'madisoft', direction: 'up' })
  })
})

test('a move the server could not make says so', async () => {
  mutation.mockResolvedValue({ kind: 'not-found' })
  renderActions(0)

  fireEvent.click(
    await screen.findByRole('button', { name: 'Sposta giù SDK e-receipts' }),
  )

  expect(await screen.findByText(/Non riesco a spostare/)).toBeDefined()
})

test('the first project cannot move up and the last cannot move down', async () => {
  renderActions(0)

  expect(
    (
      await screen.findByRole('button', { name: 'Sposta su SDK e-receipts' })
    ).getAttribute('aria-disabled'),
  ).toBe('true')
  cleanup()
  renderActions(1)
  expect(
    (
      await screen.findByRole('button', { name: 'Sposta giù Gestionale' })
    ).getAttribute('aria-disabled'),
  ).toBe('true')
})

test('with a filter on, the order cannot be changed', async () => {
  renderActions(1, false)

  expect(
    (
      await screen.findByRole('button', { name: 'Sposta su Gestionale' })
    ).getAttribute('aria-disabled'),
  ).toBe('true')
})

test('hiding a project saves its draft with isHidden on', async () => {
  renderActions(0)

  fireEvent.click(
    await screen.findByRole('button', { name: 'Nascondi SDK e-receipts' }),
  )

  await waitFor(() => {
    expect(mutation).toHaveBeenCalledWith({
      edit: {
        collection: 'project',
        key: 'sdk',
        fields: { isHidden: true },
      },
    })
  })
})

test('a project a note links is refused with the reason', async () => {
  mutation.mockResolvedValue({ kind: 'linked' })
  renderActions(0)

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina SDK e-receipts' }),
  )
  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina il progetto' }),
  )

  expect(await screen.findByText(/collegato da una nota/)).toBeDefined()
})

test('deleting asks first, and a project that is live is refused with the reason', async () => {
  mutation.mockResolvedValue({ kind: 'live' })
  renderActions(0)

  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina SDK e-receipts' }),
  )
  expect(mutation).not.toHaveBeenCalled()
  fireEvent.click(
    await screen.findByRole('button', { name: 'Elimina il progetto' }),
  )

  expect(
    await screen.findByText(/già pubblicato: non si elimina/),
  ).toBeDefined()
  expect(mutation).toHaveBeenCalledWith({ key: 'sdk' })
})
