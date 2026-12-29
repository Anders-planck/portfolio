// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { type ReactNode, useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { readFieldInError } from '../../entities/draft/entry-errors'
import { HeldTexts } from '../../entities/draft/held-texts'
import {
  type EditableMilestoneDraft,
  milestoneDraftQueryOptions,
  milestoneFindingsQueryOptions,
} from '../../entities/milestone/milestone-draft'
import {
  milestoneListQueryOptions,
  type MilestoneRow,
  type PercorsoEditorLimits,
  percorsoEditorLimitsQueryOptions,
} from '../../entities/percorso/percorso-query-options'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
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
  isLive: false,
}
const SECOND: MilestoneRow = {
  key: 'a-cube',
  title: 'A-Cube',
  startedOn: { year: 2023, month: 3 },
  endedOn: null,
  faceNumber: 2,
  revision: 5,
  isLive: false,
}

const STEP_DRAFT = {
  collection: 'milestone',
  revision: 3,
  savedAt: 1,
  fields: {
    startedOn: { year: 2026, month: null },
    endedOn: null,
    faceNumber: 1,
  },
  content: {
    title: '',
    faceLabel: '',
    indexLabel: '',
    percorsoTitle: '',
    note: '',
    bullets: [],
    tags: [],
  },
}

/** The section as the page holds it: which step is open, and its saving. */
function Section({ headerRow }: { headerRow?: ReactNode }) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const { report } = useReportedSave()
  // Under the page's held texts, as the Profile renders it.
  return (
    <HeldTexts scope="shared">
      <CmsMilestonesSection
        headerRow={headerRow}
        openKey={openKey}
        onOpenChange={setOpenKey}
        changedKeys={new Set()}
        isStepSaved
        report={report}
      />
    </HeldTexts>
  )
}

function renderSection(
  rows: MilestoneRow[],
  seed?: (queryClient: QueryClient) => void,
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(milestoneListQueryOptions().queryKey, rows)
  queryClient.setQueryData(percorsoEditorLimitsQueryOptions().queryKey, LIMITS)
  seed?.(queryClient)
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

test('a save that fails after another step is opened is told by name', async () => {
  mutations.saveDraft.mockRejectedValue(new Error('refused'))
  renderSection([FIRST, SECOND], (queryClient) => {
    for (const { key, title } of [FIRST, SECOND]) {
      // Untagged: the options type every collection's draft at once.
      const draftKey: readonly unknown[] = milestoneDraftQueryOptions(
        key,
        'it',
      ).queryKey
      queryClient.setQueryData(draftKey, {
        ...STEP_DRAFT,
        content: { ...STEP_DRAFT.content, title },
      })
    }
  })

  fireEvent.click(screen.getByRole('button', { name: /Madisoft/ }))
  fireEvent.change(screen.getByLabelText('Ruolo e azienda'), {
    target: { value: 'Nuovo' },
  })
  fireEvent.click(screen.getByRole('button', { name: /A-Cube/ }))

  expect(
    await screen.findByText(
      'Le ultime modifiche di «Madisoft» non sono state salvate: riaprila e riscrivile.',
    ),
  ).toBeDefined()
})

test('while the open step is unsaved the panel says why it cannot move', () => {
  renderSection([FIRST, SECOND], (queryClient) => {
    // Untagged: the options type every collection's draft at once.
    const draftKey: readonly unknown[] = milestoneDraftQueryOptions(
      FIRST.key,
      'it',
    ).queryKey
    queryClient.setQueryData(draftKey, STEP_DRAFT)
  })
  const waits = CMS_PERCORSO_MESSAGES.milestones.waitForSave
  fireEvent.click(screen.getByRole('button', { name: /Madisoft/ }))
  expect(screen.queryByText(waits)).toBeNull()

  fireEvent.change(screen.getByLabelText('Ruolo e azienda'), {
    target: { value: 'Nuovo' },
  })

  expect(screen.getByText(waits)).toBeDefined()
})

test.each([
  ['Madisoft', 'sopra', 'sotto'],
  ['A-Cube', 'sotto', 'sopra'],
])('%s, at an end of the list, cannot move %s', (name, blocked, open) => {
  renderSection([FIRST, SECOND])

  fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }))
  fireEvent.click(screen.getByRole('button', { name: 'Scambia faccia' }))

  const item = (side: string) =>
    screen.getByRole('menuitem', {
      name: `Scambia la faccia di ${name} con la tappa ${side}`,
    })
  expect(item(blocked).getAttribute('aria-disabled')).toBe('true')
  expect(item(open).getAttribute('aria-disabled')).not.toBe('true')
})

test('steps that cannot be read leave the header row', async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  await queryClient
    .query({
      queryKey: milestoneListQueryOptions().queryKey,
      queryFn: () => Promise.reject(new Error('down')),
    })
    .catch(() => undefined)
  render(
    <QueryClientProvider client={queryClient}>
      <Section headerRow={<li>Intestazione</li>} />
    </QueryClientProvider>,
  )

  expect(await screen.findByRole('alert')).toBeDefined()
  expect(screen.getByText('Intestazione')).toBeDefined()
  expect(screen.queryByText('Caricamento del CMS…')).toBeNull()
})

const NO_SHORT_NAME = {
  rule: 'milestone-name',
  severity: 'block',
  collection: 'milestone',
  key: 'madisoft',
  field: 'faceLabel',
  locale: 'it',
  message: '',
} as const

test('a step the checks stop says why beside its button and marks the field, until fixed', async () => {
  mutations.publish.mockResolvedValue({
    status: 'blocked',
    findings: [NO_SHORT_NAME],
  })
  let queryClient: QueryClient | undefined
  renderSection([FIRST], (client) => {
    queryClient = client
    client.setQueryData<EditableMilestoneDraft>(
      milestoneDraftQueryOptions('madisoft', 'it').queryKey,
      {
        ...STEP_DRAFT,
        collection: 'milestone',
        fields: { ...STEP_DRAFT.fields, faceNumber: 1 },
        content: {
          ...STEP_DRAFT.content,
          title: 'Software Engineer · Madisoft',
        },
      },
    )
    client.setQueryData(milestoneFindingsQueryOptions('madisoft').queryKey, [
      NO_SHORT_NAME,
    ])
  })
  fireEvent.click(screen.getByRole('button', { name: /Madisoft/ }))
  fireEvent.click(
    await screen.findByRole('button', { name: 'Pubblica la tappa' }),
  )

  const notices = () =>
    screen
      .queryAllByRole('alert')
      .filter(({ textContent }) => textContent.includes('bloccata'))
  await waitFor(() => {
    expect(notices().map(({ textContent }) => textContent)).toEqual([
      'Pubblicazione bloccata dai controlli. 1 blocco: manca il nome breve · italiano.',
    ])
  })
  const shortName = screen.getByLabelText('Nome breve sulla faccia')
  expect(shortName.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getAllByText('Manca il nome breve.')).not.toHaveLength(0)

  act(() => {
    queryClient?.setQueryData(
      milestoneFindingsQueryOptions('madisoft').queryKey,
      [],
    )
  })
  await waitFor(() => {
    expect(notices()).toEqual([])
  })
  expect(
    screen
      .getByLabelText('Nome breve sulla faccia')
      .getAttribute('aria-invalid'),
  ).not.toBe('true')
})

test('a step taken to the Cestino lets go of what the page held for it', async () => {
  renderSection([FIRST, SECOND], (client) => {
    client.setQueryData<EditableMilestoneDraft>(
      milestoneDraftQueryOptions('madisoft', 'it').queryKey,
      {
        ...STEP_DRAFT,
        collection: 'milestone',
        fields: { ...STEP_DRAFT.fields, faceNumber: 1 },
        content: {
          ...STEP_DRAFT.content,
          title: 'Software Engineer · Madisoft',
        },
      },
    )
    client.setQueryData(milestoneFindingsQueryOptions('madisoft').queryKey, [])
  })
  fireEvent.click(screen.getByRole('button', { name: /Madisoft/ }))
  const startYear = await screen.findByLabelText('Anno di inizio')
  fireEvent.change(startYear, { target: { value: '1800' } })
  fireEvent.blur(startYear)
  expect(readFieldInError()).toBe('Anno di inizio')

  fireEvent.click(screen.getByRole('button', { name: /^Elimina la tappa / }))
  fireEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', {
      name: 'Elimina la tappa',
    }),
  )

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  expect(readFieldInError()).toBeNull()
})
