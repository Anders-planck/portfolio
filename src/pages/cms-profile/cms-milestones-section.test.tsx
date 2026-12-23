// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  milestoneListQueryOptions,
  type MilestoneRow,
  type PercorsoEditorLimits,
  percorsoEditorLimitsQueryOptions,
} from '../../entities/percorso/percorso-query-options'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CmsMilestonesSection } from './cms-milestones-section'
import { useReportedSave } from './use-reported-save'

const mutations = vi.hoisted(() => ({
  saveDraft: vi.fn(),
  swapFaces: vi.fn(),
  publish: vi.fn(),
}))
vi.mock('convex/react', async () => {
  const { getFunctionName } = await import('convex/server')
  return {
    useMutation: (reference: Parameters<typeof getFunctionName>[0]) => {
      const name = getFunctionName(reference)
      if (name === 'percorso:swapFaces') {
        return mutations.swapFaces
      }
      if (name === 'content:publish') {
        return mutations.publish
      }
      return mutations.saveDraft
    },
  }
})

beforeEach(() => {
  mutations.saveDraft.mockReset()
  mutations.swapFaces.mockReset()
  mutations.publish.mockReset()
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
  revision: 3,
}
const SECOND: MilestoneRow = {
  key: 'a-cube',
  title: 'A-Cube',
  startedOn: { year: 2023, month: 3 },
  endedOn: null,
  faceNumber: 2,
  revision: 5,
}

/** The section as the page holds it: which step is open, and its saving. */
function Section() {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const { report } = useReportedSave()
  return (
    <CmsMilestonesSection
      headerRow={null}
      openKey={openKey}
      onOpenChange={setOpenKey}
      changedKeys={new Set()}
      isStepSaved
      report={report}
    />
  )
}

function renderSection(rows: MilestoneRow[]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(milestoneListQueryOptions().queryKey, rows)
  queryClient.setQueryData(percorsoEditorLimitsQueryOptions().queryKey, LIMITS)
  render(
    <QueryClientProvider client={queryClient}>
      <Section />
    </QueryClientProvider>,
  )
}

/** Opens Madisoft and takes its move down from the panel's "Scambia faccia". */
function moveMadisoftDown() {
  fireEvent.click(screen.getByRole('button', { name: /Madisoft/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Scambia faccia' }))
  fireEvent.click(
    screen.getByRole('menuitem', {
      name: 'Scambia la faccia di Madisoft con la tappa sotto',
    }),
  )
}

test('a move swaps the faces in one server call at the revisions the owner saw', async () => {
  mutations.swapFaces.mockResolvedValue({
    kind: 'swapped',
    first: { key: 'madisoft', revision: 4 },
    second: { key: 'a-cube', revision: 6 },
  })
  renderSection([FIRST, SECOND])

  moveMadisoftDown()

  expect(
    await screen.findByText(
      'Madisoft: ora sulla faccia 2, scambiata con A-Cube',
    ),
  ).toBeDefined()
  expect(mutations.swapFaces).toHaveBeenCalledWith({
    first: { key: 'madisoft', revision: 3 },
    second: { key: 'a-cube', revision: 5 },
  })
  // No two separate saves: the swap is one call.
  expect(mutations.saveDraft).not.toHaveBeenCalled()
})

test('after a swap the two steps are published together in one release', async () => {
  mutations.swapFaces.mockResolvedValue({
    kind: 'swapped',
    first: { key: 'madisoft', revision: 4 },
    second: { key: 'a-cube', revision: 6 },
  })
  mutations.publish.mockResolvedValue({ kind: 'published' })
  renderSection([FIRST, SECOND])

  moveMadisoftDown()
  fireEvent.click(
    await screen.findByRole('button', { name: 'Pubblica le due tappe' }),
  )

  await waitFor(() => {
    expect(mutations.publish).toHaveBeenCalledWith({
      selection: [
        { collection: 'milestone', key: 'madisoft', revision: 4 },
        { collection: 'milestone', key: 'a-cube', revision: 6 },
      ],
      note: '',
      requestId: expect.any(String) as string,
    })
  })
})

test('a stale swap changes nothing and says to try again', async () => {
  mutations.swapFaces.mockResolvedValue({ kind: 'stale' })
  renderSection([FIRST, SECOND])

  moveMadisoftDown()

  expect(
    await screen.findByText(
      'Una delle due tappe è cambiata nel frattempo: le facce non sono state scambiate, riprova.',
    ),
  ).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Pubblica le due tappe' })).toBe(
    null,
  )
})

test('a swap that cannot reach the server says so', async () => {
  mutations.swapFaces.mockRejectedValue(new Error('offline'))
  renderSection([FIRST, SECOND])

  moveMadisoftDown()

  expect(
    await screen.findByText('Non riesco a scambiare le facce: riprova.'),
  ).toBeDefined()
})

test('adding a step saves it on the first free face', async () => {
  mutations.saveDraft.mockResolvedValue({ revision: 1 })
  renderSection([FIRST, { ...SECOND, faceNumber: 3 }])

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi tappa' }))

  await waitFor(() => {
    expect(mutations.saveDraft).toHaveBeenCalledWith({
      edit: {
        collection: 'milestone',
        key: expect.stringMatching(/^tappa-[0-9a-f]{8}$/) as string,
        fields: { faceNumber: 2 },
      },
    })
  })
})

test('a failed add says so', async () => {
  mutations.saveDraft.mockRejectedValue(new Error('offline'))
  renderSection([FIRST])

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi tappa' }))

  expect(
    await screen.findByText('Non riesco ad aggiungere la tappa: riprova.'),
  ).toBeDefined()
})
