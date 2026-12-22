// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  type ProjectChoice,
  projectChoicesQueryOptions,
} from '../../entities/project/project-choices-query-options'
import { ProjectColorsEditor } from './project-colors-editor'

const PROJECTS: ProjectChoice[] = [
  { key: 'madisoft', title: 'Madisoft', colorToken: 'surface' },
  { key: 'sdk', title: 'SDK e-receipts', colorToken: 'blue' },
]

const saveDraft = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => saveDraft }))

afterEach(() => {
  cleanup()
  saveDraft.mockReset()
})

function renderEditor(configure: (queryClient: QueryClient) => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  configure(queryClient)
  render(
    <QueryClientProvider client={queryClient}>
      <ProjectColorsEditor />
    </QueryClientProvider>,
  )
}

function renderWithProjects(projects = PROJECTS) {
  renderEditor((queryClient) => {
    queryClient.setQueryData(projectChoicesQueryOptions().queryKey, projects)
  })
}

async function chooseColor(project: string, token: string) {
  fireEvent.click(
    screen.getByRole('combobox', { name: `Colore di ${project}` }),
  )
  // The open list renders each option twice in happy-dom: any one will do.
  const [option] = await screen.findAllByRole('option', { name: token })
  if (option === undefined) {
    throw new Error(`No option ${token}`)
  }
  fireEvent.click(option)
}

test('each project is listed with its colour token', () => {
  renderWithProjects()

  expect(screen.getByText('Madisoft')).toBeDefined()
  expect(screen.getByText('SDK e-receipts')).toBeDefined()
  expect(
    screen.getByRole('combobox', { name: 'Colore di Madisoft' }),
  ).toBeDefined()
})

test('with no projects it says so', () => {
  renderWithProjects([])

  expect(screen.getByText('Nessun progetto.')).toBeDefined()
})

test('a project list that cannot be read says so', async () => {
  renderEditor((queryClient) => {
    queryClient.setDefaultOptions({
      queries: {
        retry: false,
        queryFn: () => Promise.reject(new Error('offline')),
      },
    })
  })

  expect(
    await screen.findByText('Non riesco a leggere i progetti.'),
  ).toBeDefined()
})

test('choosing a colour saves it in the draft of that project', async () => {
  saveDraft.mockResolvedValue(undefined)
  renderWithProjects()

  await chooseColor('Madisoft', 'teal')

  expect(saveDraft).toHaveBeenCalledWith({
    edit: {
      collection: 'project',
      key: 'madisoft',
      fields: { colorToken: 'teal' },
    },
  })
})

test('a colour that could not be saved says so', async () => {
  saveDraft.mockRejectedValue(new Error('offline'))
  renderWithProjects()

  await chooseColor('Madisoft', 'teal')

  expect(await screen.findByText('Colore non salvato: riprova.')).toBeDefined()
})

test('while the projects are read the card says so', () => {
  renderEditor((queryClient) => {
    queryClient.setQueryDefaults(projectChoicesQueryOptions().queryKey, {
      queryFn: () => new Promise(() => undefined),
    })
  })

  expect(screen.getByRole('status').textContent).toBe('Caricamento…')
})
