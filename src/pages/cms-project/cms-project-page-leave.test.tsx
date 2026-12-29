// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  closeTab,
  renderInLeaveGuard,
} from '../../entities/draft/leave-guard.fixture'
import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
  PROJECT_ROWS,
} from '../../entities/project/project.fixture'
import {
  projectChecksQueryOptions,
  projectDraftQueryOptions,
  projectRowsQueryOptions,
} from '../../entities/project/project-draft'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CmsProjectPage } from './cms-project-page'

runWithoutWebAnimations()

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))

beforeEach(() => {
  mutation.mockResolvedValue({ savedAt: Date.now(), revision: 5 })
})
afterEach(() => {
  cleanup()
  mutation.mockReset()
})

test('a closing tab is warned of a year still in its field', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectRowsQueryOptions().queryKey, PROJECT_ROWS)
  queryClient.setQueryData(projectDraftQueryOptions('sdk', 'it').queryKey, {
    collection: 'project',
    fields: PROJECT_FIELDS,
    content: PROJECT_CONTENT,
    revision: 3,
    savedAt: 1,
  })
  queryClient.setQueryData(projectChecksQueryOptions('sdk').queryKey, [])
  renderInLeaveGuard(
    <QueryClientProvider client={queryClient}>
      <CmsProjectPage projectKey="sdk" />
    </QueryClientProvider>,
    '/cms/progetti/sdk',
  )
  fireEvent.click(await screen.findByRole('button', { name: /^Scheda/ }))
  const year = screen.getByLabelText('Inizio · Anno')
  year.focus()
  fireEvent.change(year, { target: { value: '2027' } })

  expect(closeTab()).toBe(true)
})
