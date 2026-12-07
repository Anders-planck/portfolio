// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  milestoneListQueryOptions,
  type MilestoneRow,
  type PercorsoEditorLimits,
} from '../../entities/percorso/percorso-query-options'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CmsMilestonesSection } from './cms-milestones-section'

const saveDraft = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => saveDraft }))

beforeEach(() => {
  saveDraft.mockReset()
})
afterEach(cleanup)

runWithoutWebAnimations()

const LIMITS: PercorsoEditorLimits = {
  year: { min: 1990, max: 2099 },
  bullets: 6,
  tags: 8,
  noteLength: 200,
  itemLength: 160,
  maxMilestones: 10,
  maxStats: 6,
}
const FIRST: MilestoneRow = {
  key: 'madisoft',
  title: 'Madisoft',
  startedOn: { year: 2026, month: null },
  endedOn: null,
  faceNumber: 1,
}
const SECOND: MilestoneRow = {
  key: 'a-cube',
  title: 'A-Cube',
  startedOn: { year: 2023, month: 3 },
  endedOn: null,
  faceNumber: 2,
}

function renderSection(rows: MilestoneRow[]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(milestoneListQueryOptions().queryKey, rows)
  render(
    <QueryClientProvider client={queryClient}>
      <CmsMilestonesSection limits={LIMITS} />
    </QueryClientProvider>,
  )
}

test('a move swaps the faces of the two steps and announces the new face', async () => {
  saveDraft.mockResolvedValue({ revision: 1 })
  renderSection([FIRST, SECOND])

  fireEvent.click(screen.getByRole('button', { name: 'Sposta giù Madisoft' }))

  expect(await screen.findByText('Madisoft: ora sulla faccia 2')).toBeDefined()
  expect(saveDraft).toHaveBeenCalledWith({
    edit: {
      collection: 'milestone',
      key: 'madisoft',
      fields: { faceNumber: 2 },
    },
  })
  expect(saveDraft).toHaveBeenCalledWith({
    edit: { collection: 'milestone', key: 'a-cube', fields: { faceNumber: 1 } },
  })
})

test('a move that fails half way puts the first step back, so no two share a face', async () => {
  saveDraft
    .mockResolvedValueOnce({ revision: 1 })
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ revision: 2 })
  renderSection([FIRST, SECOND])

  fireEvent.click(screen.getByRole('button', { name: 'Sposta giù Madisoft' }))

  expect(
    await screen.findByText('Non riesco a spostare la tappa: riprova.'),
  ).toBeDefined()
  await waitFor(() => {
    expect(saveDraft).toHaveBeenLastCalledWith({
      edit: {
        collection: 'milestone',
        key: 'madisoft',
        fields: { faceNumber: 1 },
      },
    })
  })
})

test('adding a step saves it on the face of its place and opens it', async () => {
  saveDraft.mockResolvedValue({ revision: 1 })
  renderSection([FIRST, SECOND])

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi tappa' }))

  await waitFor(() => {
    expect(saveDraft).toHaveBeenCalledWith({
      edit: {
        collection: 'milestone',
        key: expect.stringMatching(/^tappa-[0-9a-f]{8}$/) as string,
        fields: { faceNumber: 3 },
      },
    })
  })
})

test('a failed add says so', async () => {
  saveDraft.mockRejectedValue(new Error('offline'))
  renderSection([FIRST])

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi tappa' }))

  expect(
    await screen.findByText('Non riesco ad aggiungere la tappa: riprova.'),
  ).toBeDefined()
})
