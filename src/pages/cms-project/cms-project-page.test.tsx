// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
  PROJECT_ROWS,
} from '../../entities/project/project.fixture'
import {
  type EditableProjectDraft,
  projectChecksQueryOptions,
  projectDraftQueryOptions,
  projectRowsQueryOptions,
} from '../../entities/project/project-draft'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { CmsProjectPage } from './cms-project-page'

runWithoutWebAnimations()

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

beforeEach(() => {
  mutation.mockReset()
  mutation.mockResolvedValue({ savedAt: Date.now(), revision: 5 })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const DRAFT: EditableProjectDraft = {
  collection: 'project',
  fields: PROJECT_FIELDS,
  content: PROJECT_CONTENT,
  revision: 3,
  savedAt: 1,
}

function renderEditor(key: string) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectRowsQueryOptions().queryKey, PROJECT_ROWS)
  queryClient.setQueryData(projectDraftQueryOptions(key, 'it').queryKey, DRAFT)
  queryClient.setQueryData(projectChecksQueryOptions(key).queryKey, [])
  return renderAtPath(
    <CmsProjectPage projectKey={key} />,
    `/cms/progetti/${key}`,
    queryClient,
  )
}

test('the editor opens the project with its sections, checks and publish', async () => {
  renderEditor('sdk')

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Expo Mutual TLS' }),
  ).toBeDefined()
  expect(screen.getByRole('button', { name: /^Numeri/ })).toBeDefined()
  expect(screen.getByRole('button', { name: 'Pubblica' })).toBeDefined()
  expect(screen.getByText('Nessun blocco, nessun avviso')).toBeDefined()
})

test('a key no project has says the project does not exist', async () => {
  renderEditor('nope')

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Questo progetto non esiste',
    }),
  ).toBeDefined()
})

test('typing saves the draft after a pause, to that project and locale', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  renderEditor('sdk')

  fireEvent.click(await screen.findByRole('button', { name: /^Scheda/ }))
  fireEvent.change(screen.getByLabelText('Titolo'), {
    target: { value: 'Nuovo titolo' },
  })
  await vi.advanceTimersByTimeAsync(2000)

  expect(mutation).toHaveBeenCalledWith({
    edit: {
      collection: 'project',
      key: 'sdk',
      localeEdit: { locale: 'it', content: { title: 'Nuovo titolo' } },
    },
  })
})

test('a text typed just before closing the panel is still saved', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  renderEditor('sdk')

  fireEvent.click(await screen.findByRole('button', { name: /^Problema/ }))
  fireEvent.change(screen.getByLabelText('Il problema'), {
    target: { value: 'Scritto e chiuso.' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  await vi.advanceTimersByTimeAsync(2000)

  expect(mutation).toHaveBeenCalledWith({
    edit: {
      collection: 'project',
      key: 'sdk',
      localeEdit: { locale: 'it', content: { problem: 'Scritto e chiuso.' } },
    },
  })
})

test('a list that cannot be read says so, without a loading left under it', async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, retryOnMount: false } },
  })
  await queryClient
    .query({
      queryKey: projectRowsQueryOptions().queryKey,
      queryFn: () => Promise.reject(new Error('down')),
    })
    .catch(() => undefined)
  queryClient.setQueryDefaults(projectDraftQueryOptions('sdk', 'it').queryKey, {
    enabled: false,
  })
  renderAtPath(
    <CmsProjectPage projectKey="sdk" />,
    '/cms/progetti/sdk',
    queryClient,
  )

  expect(await screen.findByText('Non riesco a leggere la bozza')).toBeDefined()
  expect(screen.queryByText('Caricamento della bozza…')).toBeNull()
})

/** Scheda open, with 2150 typed into the start year and left. */
async function typeYearOutOfRange() {
  fireEvent.click(await screen.findByRole('button', { name: /^Scheda/ }))
  const year = screen.getByLabelText('Inizio · Anno')
  fireEvent.change(year, { target: { value: '2150' } })
  fireEvent.blur(year)
}

test('a year out of range holds back only itself: the other fields are saved', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  renderEditor('sdk')

  await typeYearOutOfRange()
  fireEvent.change(screen.getByLabelText('Titolo'), {
    target: { value: 'Nuovo titolo' },
  })
  await vi.advanceTimersByTimeAsync(2000)

  expect(JSON.stringify(mutation.mock.calls)).toContain('Nuovo titolo')
  expect(JSON.stringify(mutation.mock.calls)).not.toContain('2150')
  expect(
    screen.getAllByText('Non salvato: correggi il campo segnato'),
  ).not.toHaveLength(0)
  expect(screen.queryByText(/per salvare/)).toBeNull()
})

test('a field in error leaves publish and the locale switch to use', async () => {
  renderEditor('sdk')

  await typeYearOutOfRange()

  const en = screen.getByRole('radio', { name: 'EN' })
  expect(en.getAttribute('aria-disabled')).not.toBe('true')
  expect(en.hasAttribute('disabled')).toBe(false)
  expect(
    screen
      .getByRole('button', { name: 'Pubblica' })
      .getAttribute('aria-disabled'),
  ).not.toBe('true')
})

test('a year out of range stays in its field, marked, in another language', async () => {
  const { queryClient } = renderEditor('sdk')
  queryClient.setQueryData(
    projectDraftQueryOptions('sdk', 'en').queryKey,
    DRAFT,
  )

  await typeYearOutOfRange()
  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))

  const year = await screen.findByLabelText('Inizio · Anno')
  expect((year as HTMLInputElement).value).toBe('2150')
  expect(year.getAttribute('aria-invalid')).toBe('true')
  expect(
    screen.getAllByText('Scrivi un anno da 1990 a 2099.'),
  ).not.toHaveLength(0)
})

test('an address that cannot be followed stays, marked, and is never saved', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { queryClient } = renderEditor('sdk')
  queryClient.setQueryData(
    projectDraftQueryOptions('sdk', 'en').queryKey,
    DRAFT,
  )

  fireEvent.click(await screen.findByRole('button', { name: /^Scheda/ }))
  fireEvent.change(screen.getByLabelText('Repository'), {
    target: { value: 'javascript:alert(1)' },
  })
  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  await vi.advanceTimersByTimeAsync(2000)

  const repository = await screen.findByLabelText('Repository')
  expect((repository as HTMLInputElement).value).toBe('javascript:alert(1)')
  expect(repository.getAttribute('aria-invalid')).toBe('true')
  expect(
    screen.getAllByText(
      'Un indirizzo non si può aprire: usa https://, mailto: o un /percorso del sito.',
    ),
  ).not.toHaveLength(0)
  expect(JSON.stringify(mutation.mock.calls)).not.toContain('javascript')
})

test('a refused address stays in its own language only', async () => {
  const { queryClient } = renderEditor('sdk')
  queryClient.setQueryData(
    projectDraftQueryOptions('sdk', 'en').queryKey,
    DRAFT,
  )

  fireEvent.click(await screen.findByRole('button', { name: /^SEO/ }))
  fireEvent.change(screen.getByLabelText('Indirizzo in questa lingua'), {
    target: { value: 'Non Va' },
  })
  expect(
    screen.getAllByText(
      'L’indirizzo deve essere fatto di parole minuscole unite da trattini, da 2 a 64 caratteri.',
    ),
  ).not.toHaveLength(0)
  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  const english = await screen.findByLabelText('Indirizzo in questa lingua')
  expect((english as HTMLInputElement).value).toBe(PROJECT_CONTENT.seoSlug)
  fireEvent.click(screen.getByRole('radio', { name: 'IT' }))

  const italian = await screen.findByLabelText('Indirizzo in questa lingua')
  expect((italian as HTMLInputElement).value).toBe('Non Va')
})
