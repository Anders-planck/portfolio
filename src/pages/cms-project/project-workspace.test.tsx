// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { METRICS_OVERVIEW_QUERY_OPTIONS } from '../../entities/metric/metrics-overview-query-options'
import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
} from '../../entities/project/project.fixture'
import {
  type EditableProjectDraft,
  projectChecksQueryOptions,
} from '../../entities/project/project-draft'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import type { ProjectSectionId } from '../../widgets/project-editor/to-project-sections'
import { ProjectWorkspace } from './project-workspace'

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

beforeEach(() => {
  mutation.mockReset()
  mutation.mockResolvedValue({ savedAt: Date.now(), revision: 5 })
})
afterEach(cleanup)

function toDraft(title: string): EditableProjectDraft {
  return {
    collection: 'project',
    fields: PROJECT_FIELDS,
    content: { ...PROJECT_CONTENT, title },
    revision: 3,
    savedAt: 1,
  }
}

function renderWorkspace(title: string, onLocaleChange = vi.fn()) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectChecksQueryOptions('sdk').queryKey, [])
  queryClient.setQueryData(METRICS_OVERVIEW_QUERY_OPTIONS.queryKey, {
    isGithubTokenSet: false,
    largeNumberStyle: 'exact',
    metrics: [],
  })
  renderAtPath(
    <ProjectWorkspace
      projectKey="sdk"
      draft={toDraft(title)}
      locale="it"
      onLocaleChange={onLocaleChange}
      openId={null}
      onOpenChange={vi.fn()}
      held={{}}
      onHold={vi.fn()}
    />,
    '/cms/progetti/sdk',
    queryClient,
  )
  return onLocaleChange
}

test('the heading is the project title, or says the project has none', async () => {
  renderWorkspace('')

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Progetto senza titolo',
    }),
  ).toBeDefined()
})

test('it holds a row per section and publish in the header', async () => {
  renderWorkspace('Expo Mutual TLS')

  expect(
    await screen.findByRole('list', { name: 'Sezioni del progetto' }),
  ).toBeDefined()
  expect(screen.getByRole('button', { name: 'Pubblica' })).toBeDefined()
  expect(screen.getByRole('button', { name: /^Controlli/ })).toBeDefined()
})

test('picking another locale asks to open it', async () => {
  const onLocaleChange = renderWorkspace('Expo Mutual TLS')

  fireEvent.click(await screen.findByRole('radio', { name: /English|EN/ }))

  expect(onLocaleChange).toHaveBeenCalledWith('en')
})

/** The workspace with its open section kept, as the page keeps it. */
function OpenWorkspace({ draft }: { draft: EditableProjectDraft }) {
  const [openId, setOpenId] = useState<ProjectSectionId | null>('checks')
  return (
    <ProjectWorkspace
      projectKey="sdk"
      draft={draft}
      locale="it"
      onLocaleChange={vi.fn()}
      openId={openId}
      onOpenChange={setOpenId}
      held={{}}
      onHold={vi.fn()}
    />
  )
}

test('a row of Controlli opens the field it names, focused, with its error under it', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectChecksQueryOptions('sdk').queryKey, [
    {
      collection: 'project',
      key: 'sdk',
      rule: 'project-problem-title',
      severity: 'block',
      field: 'problemTitle',
      locale: 'it',
      message: 'x',
    },
  ])
  const draft = toDraft('Expo Mutual TLS')
  renderAtPath(
    <OpenWorkspace
      draft={{ ...draft, content: { ...draft.content, problemTitle: '' } }}
    />,
    '/cms/progetti/sdk',
    queryClient,
  )

  fireEvent.click(
    await screen.findByRole('button', {
      name: /^Manca il titolo del problema/,
    }),
  )

  const title = await screen.findByLabelText('Titolo del problema')
  expect(document.activeElement).toBe(title)
  expect(
    screen.getByText(
      'Manca il titolo del problema: senza, il progetto non si pubblica.',
    ),
  ).toBeDefined()
})

test('a row of Controlli on a link opens Scheda on that link, focused and marked', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectChecksQueryOptions('sdk').queryKey, [
    {
      collection: 'project',
      key: 'sdk',
      rule: 'unsafe-address',
      severity: 'block',
      field: 'links.live',
      locale: null,
      message: 'x',
    },
  ])
  renderAtPath(
    <OpenWorkspace draft={toDraft('Expo Mutual TLS')} />,
    '/cms/progetti/sdk',
    queryClient,
  )

  fireEvent.click(
    await screen.findByRole('button', {
      name: /^Un indirizzo non si può aprire/,
    }),
  )

  const live = await screen.findByLabelText('Sito online')
  expect(document.activeElement).toBe(live)
  expect(live.getAttribute('aria-invalid')).toBe('true')
})

test('a row of Controlli on an end before the start opens Scheda on the end year, saying the start', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectChecksQueryOptions('sdk').queryKey, [
    {
      collection: 'project',
      key: 'sdk',
      rule: 'project-period',
      severity: 'block',
      field: 'endedOn.year',
      locale: null,
      message: 'x',
    },
  ])
  const draft = toDraft('Expo Mutual TLS')
  renderAtPath(
    <OpenWorkspace
      draft={{
        ...draft,
        fields: {
          ...draft.fields,
          startedOn: { year: 2025, month: 8 },
          endedOn: { year: 2019, month: 10 },
        },
      }}
    />,
    '/cms/progetti/sdk',
    queryClient,
  )

  fireEvent.click(
    await screen.findByRole('button', {
      name: /^La fine è prima dell’inizio/,
    }),
  )

  const endYear = await screen.findByLabelText('Fine · Anno')
  expect(document.activeElement).toBe(endYear)
  expect(endYear.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getAllByText('È prima dell’inizio, agosto 2025.')).not.toEqual(
    [],
  )
})
