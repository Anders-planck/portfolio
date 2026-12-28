// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { milestoneDraftQueryOptions } from '../../entities/milestone/milestone-draft'
import {
  milestoneListQueryOptions,
  percorsoEditorLimitsQueryOptions,
} from '../../entities/percorso/percorso-query-options'
import {
  type EditableProfileDraft,
  profileDraftQueryOptions,
  profileFindingsQueryOptions,
} from '../../entities/profile/profile-draft'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { CmsProfilePage } from './cms-profile-page'

const saveDraft = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => saveDraft }))

afterEach(cleanup)

runWithoutWebAnimations()

const SAVED_DRAFT: EditableProfileDraft = {
  collection: 'profile',
  revision: 3,
  savedAt: new Date(2026, 10, 25, 10, 42).getTime(),
  fields: {
    name: 'Anders Planck',
    email: 'anders@example.com',
    links: [],
    isAvailable: true,
    skills: { frontend: '', backend: '', infra: '' },
  },
  content: {
    statusLabel: 'Software Engineer · Ferrara',
    availabilityLabel: 'Disponibile',
    titleLine1: 'Software',
    titleLine2: 'Engineer.',
    subtitle: 'Frontend e full-stack in TypeScript.',
    contactLabel: 'Scrivimi',
    languages: '',
    percorsoTitle: 'Da Ferrara.',
    percorsoLead: 'Un passo alla volta.',
    percorsoOpeningIndexLabel: '',
    percorsoClosingIndexLabel: '',
    stats: [{ label: 'Lauree', value: 'Ferrara' }],
  },
}

function renderPage(seed: (queryClient: QueryClient) => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  seed(queryClient)
  render(
    <QueryClientProvider client={queryClient}>
      <CmsProfilePage />
    </QueryClientProvider>,
  )
}

function openRow(title: string) {
  fireEvent.click(screen.getByText(title))
}

test('typing in the panel keeps the focus and is saved to the Profile', async () => {
  saveDraft.mockResolvedValue({ savedAt: Date.now() })
  renderPage((queryClient) => {
    queryClient.setQueryData(
      profileDraftQueryOptions('it').queryKey,
      SAVED_DRAFT,
    )
  })

  openRow('Hero della home')
  const field = screen.getByLabelText<HTMLInputElement>('Titolo · riga 1')
  field.focus()
  fireEvent.change(field, { target: { value: 'Senior' } })

  expect(document.activeElement).toBe(field)
  expect(screen.getByText('«Senior Engineer.» · disponibile')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  cleanup()
  await vi.waitFor(() => {
    expect(saveDraft).toHaveBeenCalledWith({
      edit: {
        collection: 'profile',
        key: 'main',
        localeEdit: { locale: 'it', content: { titleLine1: 'Senior' } },
      },
    })
  })
})

test('the Profile opens on the saved draft, with when it was saved', () => {
  renderPage((queryClient) => {
    queryClient.setQueryData(
      profileDraftQueryOptions('it').queryKey,
      SAVED_DRAFT,
    )
  })

  expect(
    screen.getByRole('heading', { level: 1, name: 'Profilo' }),
  ).toBeDefined()
  openRow('Contatti e link')
  expect(
    screen.getByLabelText<HTMLInputElement>('Testo del pulsante di contatto')
      .value,
  ).toBe('Scrivimi')
  expect(screen.getByText('Salvato · 10:42')).toBeDefined()
})

test('an unsaved edit holds back publish and the locale switch', () => {
  renderPage((queryClient) => {
    queryClient.setQueryData(
      profileDraftQueryOptions('it').queryKey,
      SAVED_DRAFT,
    )
  })

  openRow('Hero della home')
  fireEvent.change(screen.getByLabelText('Sottotitolo'), {
    target: { value: 'Nuovo' },
  })

  // In the header and in the panel.
  expect(screen.getAllByText('Modifiche da salvare…')).not.toHaveLength(0)
  expect(
    screen.getByRole('radio', { name: 'EN' }).hasAttribute('disabled') ||
      screen
        .getByRole('radio', { name: 'EN' })
        .getAttribute('aria-disabled') === 'true',
  ).toBe(true)
  expect(
    screen
      .getByRole('button', { name: 'Pubblica' })
      .getAttribute('aria-disabled'),
  ).toBe('true')
})

test('while the draft loads the page says so', () => {
  renderPage(() => undefined)

  expect(screen.getAllByText('Caricamento del CMS…')).not.toHaveLength(0)
})

/** A saved step, A-Cube, in the Percorso list. */
function seedStep(queryClient: QueryClient) {
  queryClient.setQueryData(milestoneListQueryOptions().queryKey, [
    {
      key: 'a-cube',
      title: 'A-Cube',
      startedOn: { year: 2023, month: 3 },
      endedOn: null,
      faceNumber: 1,
      revision: 1,
      isLive: false,
    },
  ])
  queryClient.setQueryData(percorsoEditorLimitsQueryOptions().queryKey, {
    year: { min: 1990, max: 2099 },
    bullets: 6,
    tags: 8,
    noteLength: 200,
    itemLength: 160,
    maxMilestones: 10,
    maxStats: 6,
  })
  queryClient.setQueryData(
    milestoneDraftQueryOptions('a-cube', 'it').queryKey,
    {
      collection: 'milestone',
      revision: 1,
      savedAt: 1,
      fields: {
        startedOn: { year: 2023, month: 3 },
        endedOn: null,
        faceNumber: 1,
      },
      content: {
        title: 'A-Cube',
        faceLabel: '',
        indexLabel: '',
        percorsoTitle: '',
        note: '',
        bullets: [],
        tags: [],
      },
    },
  )
}

test('a Profile save that failed is not hidden by a step that is saved', async () => {
  saveDraft.mockRejectedValue(new Error('refused'))
  renderPage((queryClient) => {
    queryClient.setQueryData(
      profileDraftQueryOptions('it').queryKey,
      SAVED_DRAFT,
    )
    seedStep(queryClient)
  })

  openRow('Hero della home')
  fireEvent.change(screen.getByLabelText('Titolo · riga 1'), {
    target: { value: 'Senior' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  await vi.waitFor(
    () => {
      expect(screen.getByText('Salvataggio non riuscito')).toBeDefined()
    },
    { timeout: 2000 },
  )
  fireEvent.click(screen.getByRole('button', { name: /A-Cube/ }))

  expect(screen.getByText('Salvataggio non riuscito')).toBeDefined()
})

test('a field in error says the one status of the CMS', () => {
  renderPage((queryClient) => {
    queryClient.setQueryData(
      profileDraftQueryOptions('it').queryKey,
      SAVED_DRAFT,
    )
  })

  openRow('Contatti e link')
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'non-una-mail' },
  })

  expect(
    screen.getAllByText('Non salvato: correggi il campo segnato'),
  ).not.toHaveLength(0)
  expect(screen.queryByText('Correggi «Email» per salvare.')).toBeNull()
})

function typeWrongEmail() {
  openRow('Contatti e link')
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'non-una-mail' },
  })
}

test('a field in error holds back only itself: the other fields are saved', async () => {
  saveDraft.mockResolvedValue({ savedAt: Date.now() })
  renderPage((queryClient) => {
    queryClient.setQueryData(
      profileDraftQueryOptions('it').queryKey,
      SAVED_DRAFT,
    )
  })

  typeWrongEmail()
  fireEvent.change(screen.getByRole('textbox', { name: 'Nome' }), {
    target: { value: 'Anders P.' },
  })

  await vi.waitFor(
    () => {
      expect(JSON.stringify(saveDraft.mock.calls)).toContain('Anders P.')
    },
    { timeout: 3000 },
  )
  expect(JSON.stringify(saveDraft.mock.calls)).not.toContain('non-una-mail')
})

test('a field in error leaves publish, preview and the locale switch to use', () => {
  renderPage((queryClient) => {
    queryClient.setQueryData(
      profileDraftQueryOptions('it').queryKey,
      SAVED_DRAFT,
    )
  })

  typeWrongEmail()

  const en = screen.getByRole('radio', { name: 'EN' })
  expect(en.hasAttribute('disabled')).toBe(false)
  expect(en.getAttribute('aria-disabled')).not.toBe('true')
  for (const name of ['Pubblica', 'Anteprima']) {
    expect(
      screen.getByRole('button', { name }).getAttribute('aria-disabled'),
    ).not.toBe('true')
  }
})

test('refused text stays, marked, in another language and in a panel opened again', () => {
  renderPage((queryClient) => {
    for (const locale of ['it', 'en'] as const) {
      queryClient.setQueryData(
        profileDraftQueryOptions(locale).queryKey,
        SAVED_DRAFT,
      )
    }
  })

  typeWrongEmail()
  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  const email = screen.getByRole('textbox', { name: 'Email' })
  expect((email as HTMLInputElement).value).toBe('non-una-mail')
  expect(email.getAttribute('aria-invalid')).toBe('true')

  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  expect(
    screen.getAllByText('Non salvato: correggi il campo segnato'),
  ).not.toHaveLength(0)
  openRow('Contatti e link')
  expect(
    screen.getByRole<HTMLInputElement>('textbox', { name: 'Email' }).value,
  ).toBe('non-una-mail')
})

const NO_TEXT = {
  rule: 'profile-text',
  severity: 'block',
  collection: 'profile',
  key: 'main',
  field: 'subtitle',
  locale: 'it',
  message: '',
} as const

test('a Profile the checks stop says why beside «Pubblica il profilo», until fixed', async () => {
  saveDraft.mockResolvedValue({ status: 'blocked', findings: [NO_TEXT] })
  let queryClient: QueryClient | undefined
  renderPage((client) => {
    queryClient = client
    client.setQueryData(profileDraftQueryOptions('it').queryKey, SAVED_DRAFT)
    client.setQueryData(profileFindingsQueryOptions().queryKey, [NO_TEXT])
  })
  openRow('Contatti e link')
  fireEvent.click(screen.getByRole('button', { name: 'Pubblica il profilo' }))

  const notices = () =>
    screen
      .queryAllByRole('alert')
      .filter(({ textContent }) => textContent.includes('bloccata dai'))
      .map(({ textContent }) => textContent)
  await waitFor(() => {
    expect(notices()).toEqual([
      'Pubblicazione bloccata dai controlli. 1 blocco: manca il testo · Sottotitolo · italiano.',
    ])
  })

  act(() => {
    queryClient?.setQueryData(profileFindingsQueryOptions().queryKey, [])
  })
  await waitFor(() => {
    expect(notices()).toEqual([])
  })
})

test('a Profile field in error is not said in a step’s panel', () => {
  renderPage((queryClient) => {
    queryClient.setQueryData(
      profileDraftQueryOptions('it').queryKey,
      SAVED_DRAFT,
    )
    seedStep(queryClient)
  })
  typeWrongEmail()
  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))

  fireEvent.click(screen.getByRole('button', { name: /A-Cube/ }))

  // The page header still says it, once.
  expect(
    screen.getAllByText('Non salvato: correggi il campo segnato'),
  ).toHaveLength(1)
})
