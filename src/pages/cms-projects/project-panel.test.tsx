// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { PROJECT_ROWS } from '../../entities/project/project.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectPanel } from './project-panel'

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

runWithoutWebAnimations()
beforeEach(() => {
  mutation.mockReset()
  mutation.mockResolvedValue(null)
})
afterEach(cleanup)

function renderPanel(rowIndex: number, isReorderEnabled = true) {
  const row = PROJECT_ROWS[rowIndex]
  if (row === undefined) {
    throw new Error('No such fixture row')
  }
  return renderAtPath(
    <ProjectPanel
      row={row}
      rows={PROJECT_ROWS}
      mark="01"
      isReorderEnabled={isReorderEnabled}
      onClose={vi.fn()}
      onRemove={vi.fn()}
    />,
    '/cms/progetti',
  )
}

async function click(name: string) {
  fireEvent.click(await screen.findByRole('button', { name }))
}

async function isDisabled(name: string) {
  const button = await screen.findByRole('button', { name })
  return button.getAttribute('aria-disabled') === 'true'
}

test('it opens the editor and shows the languages', async () => {
  renderPanel(0)

  expect(
    (await screen.findByRole('link', { name: 'Apri l’editor' })).getAttribute(
      'href',
    ),
  ).toBe('/cms/progetti/sdk')
  expect(screen.getAllByText('pronta')).toHaveLength(2)
  expect(screen.getAllByText('manca')).toHaveLength(2)
})

test('moving asks the server to move that project', async () => {
  renderPanel(0)

  await click('Sposta giù SDK e-receipts')

  await waitFor(() => {
    expect(mutation).toHaveBeenCalledWith({ key: 'sdk', direction: 'down' })
  })
  cleanup()
  renderPanel(1)
  await click('Sposta su Gestionale')
  await waitFor(() => {
    expect(mutation).toHaveBeenCalledWith({ key: 'madisoft', direction: 'up' })
  })
})

test('a move the server could not make says so', async () => {
  mutation.mockResolvedValue({ kind: 'not-found' })
  renderPanel(0)

  await click('Sposta giù SDK e-receipts')

  expect(await screen.findByText(/Non riesco a spostare/)).toBeDefined()
})

test('the ends of the list and a filtered list cannot be reordered', async () => {
  renderPanel(0)
  expect(await isDisabled('Sposta su SDK e-receipts')).toBe(true)
  cleanup()
  renderPanel(1)
  expect(await isDisabled('Sposta giù Gestionale')).toBe(true)
  cleanup()
  renderPanel(1, false)
  expect(await isDisabled('Sposta su Gestionale')).toBe(true)
})

test('hiding a project saves its draft with isHidden on', async () => {
  renderPanel(0)

  fireEvent.click(
    await screen.findByRole('switch', { name: 'Visibile sul sito' }),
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

test('only a project never published can be deleted', async () => {
  renderPanel(0)

  await screen.findByRole('link', { name: 'Apri l’editor' })
  expect(screen.queryByRole('button', { name: /^Elimina/ })).toBeNull()
})

test('deleting a draft is asked of the page', async () => {
  const [row] = PROJECT_ROWS
  if (row === undefined) {
    throw new Error('No such fixture row')
  }
  const onRemove = vi.fn()
  renderAtPath(
    <ProjectPanel
      row={{ ...row, publication: 'draft' }}
      rows={PROJECT_ROWS}
      mark="01"
      isReorderEnabled
      onClose={vi.fn()}
      onRemove={onRemove}
    />,
    '/cms/progetti',
  )

  await click('Elimina SDK e-receipts')

  expect(onRemove).toHaveBeenCalled()
})

test('what went wrong on a project is not shown on the next one', async () => {
  mutation.mockRejectedValue(new Error('offline'))
  const [first, second] = PROJECT_ROWS
  if (first === undefined || second === undefined) {
    throw new Error('No such fixture row')
  }
  const Panel = () => {
    const [row, setRow] = useState(first)
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setRow(second)
          }}
        >
          Altro
        </button>
        <ProjectPanel
          row={row}
          rows={PROJECT_ROWS}
          mark="01"
          isReorderEnabled
          onClose={vi.fn()}
          onRemove={vi.fn()}
        />
      </>
    )
  }
  renderAtPath(<Panel />, '/cms/progetti')

  await click('Sposta giù SDK e-receipts')
  const problem = 'Non riesco a spostare il progetto: riprova.'
  expect(await screen.findByText(problem)).toBeDefined()
  await click('Altro')

  expect(screen.queryByText(problem)).toBeNull()
})
