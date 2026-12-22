// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from 'vitest'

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
import { ProjectWorkspace } from './project-workspace'

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

// happy-dom rejects the `finished` promise of animations the tab strip
// cancels; without Web Animations they do not animate.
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

test('it holds the six tabs, the checks and publish beside the form', async () => {
  renderWorkspace('Expo Mutual TLS')

  expect(await screen.findAllByRole('tab')).toHaveLength(6)
  expect(screen.getByRole('button', { name: 'Pubblica' })).toBeDefined()
  expect(
    screen.getByText('Nessun problema: il progetto si può pubblicare.'),
  ).toBeDefined()
})

test('picking another locale asks to open it', async () => {
  const onLocaleChange = renderWorkspace('Expo Mutual TLS')

  fireEvent.click(await screen.findByRole('radio', { name: /English|EN/ }))

  expect(onLocaleChange).toHaveBeenCalledWith('en')
})
