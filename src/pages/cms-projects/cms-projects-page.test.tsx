// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from 'vitest'

import { PROJECT_ROWS } from '../../entities/project/project.fixture'
import { projectRowsQueryOptions } from '../../entities/project/project-draft'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { CmsProjectsPage } from './cms-projects-page'

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

// happy-dom rejects the `finished` promise of the animations a
// SegmentedControl cancels on unmount; without Web Animations it does not
// animate.
const animate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
beforeAll(() => {
  Object.defineProperty(Element.prototype, 'animate', {
    value: undefined,
    configurable: true,
  })
})
afterAll(() => {
  if (animate !== undefined) {
    Object.defineProperty(Element.prototype, 'animate', animate)
  }
})

beforeEach(() => {
  mutation.mockReset()
})
afterEach(cleanup)

function renderList(rows: typeof PROJECT_ROWS) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectRowsQueryOptions().queryKey, rows)
  return renderAtPath(<CmsProjectsPage />, '/cms/progetti', queryClient)
}

test('the list shows every project and filters by kind', async () => {
  renderList(PROJECT_ROWS)

  expect(
    await screen.findByRole('button', { name: /SDK e-receipts/ }),
  ).toBeDefined()
  fireEvent.click(screen.getByRole('radio', { name: 'Lavoro' }))

  expect(screen.queryByRole('button', { name: /SDK e-receipts/ })).toBeNull()
  expect(screen.getByRole('button', { name: /Gestionale/ })).toBeDefined()
})

test('with no projects yet the list says so', async () => {
  renderList([])

  expect(await screen.findByText('Ancora nessun progetto')).toBeDefined()
})

test('"Pubblica le modifiche" counts the projects not live as their draft is', async () => {
  renderList(PROJECT_ROWS.map((row) => ({ ...row, blockCount: 0 })))

  expect(
    await screen.findByRole('button', { name: 'Pubblica le modifiche · 1' }),
  ).toBeDefined()
})

test('a create whose answer was lost is retried with the same project key', async () => {
  mutation.mockRejectedValueOnce(new Error('network'))
  mutation.mockResolvedValue({ kind: 'created' })
  renderList([])

  fireEvent.click(await screen.findByRole('button', { name: 'Nuovo progetto' }))
  await screen.findByText('Non riesco a creare il progetto: riprova.')
  // The message can show while the button still ignores clicks as busy.
  const retry = screen.getByRole('button', { name: 'Nuovo progetto' })
  await waitFor(() => {
    expect(retry.getAttribute('aria-busy')).toBeNull()
  })
  fireEvent.click(retry)

  await waitFor(() => {
    expect(mutation).toHaveBeenCalledTimes(2)
  })
  expect(mutation.mock.calls[0]).toEqual(mutation.mock.calls[1])
})

test('reaching the limit says so', async () => {
  mutation.mockResolvedValue({ kind: 'limit-reached' })
  renderList([])

  fireEvent.click(await screen.findByRole('button', { name: 'Nuovo progetto' }))

  expect(
    await screen.findByText('Hai raggiunto il numero massimo di progetti.'),
  ).toBeDefined()
})

test('after a delete the focus goes to the next row, not to the page', async () => {
  mutation.mockResolvedValue({ kind: 'removed' })
  renderList(PROJECT_ROWS)
  const row = await screen.findByRole('button', { name: /SDK e-receipts/ })
  const next = screen.getByRole('button', { name: /Gestionale/ })
  row.focus()
  fireEvent.click(row)
  fireEvent.click(screen.getByRole('button', { name: /^Elimina / }))

  fireEvent.click(screen.getByRole('button', { name: 'Elimina il progetto' }))

  await waitFor(() => {
    expect(document.activeElement).toBe(next)
  })
})

test('a published project is asked for once, double click too, and leaves the list', async () => {
  let answer: (outcome: unknown) => void = () => undefined
  mutation.mockReturnValue(
    new Promise((resolve) => {
      answer = resolve
    }),
  )
  renderList(
    PROJECT_ROWS.map((row) => ({ ...row, publication: 'published' as const })),
  )
  fireEvent.click(await screen.findByRole('button', { name: /SDK e-receipts/ }))
  fireEvent.click(screen.getByRole('button', { name: /^Elimina / }))

  const confirm = () =>
    screen.getByRole('button', { name: /Elimina il progetto/ })
  fireEvent.click(confirm(), { detail: 1 })
  fireEvent.click(confirm(), { detail: 2 })
  expect(screen.getByText(/^È pubblicato: esce dal sito/)).toBeDefined()
  answer({ kind: 'deleted' })

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  expect(mutation).toHaveBeenCalledOnce()
})
