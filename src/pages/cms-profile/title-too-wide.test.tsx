// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import {
  appearanceDraftQueryOptions,
  type EditableAppearanceDraft,
} from '../../entities/appearance/appearance-draft'
import {
  type EditableProfileDraft,
  profileDraftQueryOptions,
  profileFindingsQueryOptions,
} from '../../entities/profile/profile-draft'
import { WIDER_FAMILY } from '../../features/theme-editor/phone-title-fit.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { LOCALES } from '../../shared/i18n/locale'
import { CmsProfilePage } from './cms-profile-page'

const mutate = vi.hoisted(() => vi.fn())
const measuring = vi.hoisted(() => ({ isFailing: false }))
vi.mock('convex/react', () => ({ useMutation: () => mutate }))
vi.mock('../../features/theme-editor/load-display-word-measure', async () => {
  const { toFixtureMeasureEm } =
    await import('../../features/theme-editor/phone-title-fit.fixture')
  return {
    loadDisplayWordMeasure: (family: string) =>
      measuring.isFailing
        ? Promise.reject(new Error('no canvas'))
        : Promise.resolve(toFixtureMeasureEm(family)),
  }
})

afterEach(() => {
  cleanup()
  mutate.mockReset()
  measuring.isFailing = false
})
runWithoutWebAnimations()

/** Tema's scale today: base 16, ratio 1.25, Figtree. */
const APPEARANCE: EditableAppearanceDraft = {
  collection: 'appearance',
  revision: 1,
  savedAt: 0,
  fields: createAppearance(),
  content: {},
}

const toProfileDraft = (titleLine2: string): EditableProfileDraft => ({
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
    titleLine2,
    subtitle: 'Frontend e full-stack in TypeScript.',
    contactLabel: 'Scrivimi',
    languages: '',
    percorsoTitle: 'Da Ferrara.',
    percorsoLead: 'Un passo alla volta.',
    percorsoOpeningIndexLabel: '',
    percorsoClosingIndexLabel: '',
    stats: [],
  },
})

function renderPage(titleLine2: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(appearanceDraftQueryOptions().queryKey, APPEARANCE)
  queryClient.setQueryData(profileFindingsQueryOptions().queryKey, [])
  for (const locale of LOCALES) {
    queryClient.setQueryData(
      profileDraftQueryOptions(locale).queryKey,
      toProfileDraft(titleLine2),
    )
  }
  render(
    <QueryClientProvider client={queryClient}>
      <CmsProfilePage />
    </QueryClientProvider>,
  )
  return queryClient
}

const TOO_WIDE =
  'Troppo larga per il telefono: accorcia la riga o riduci la scala in Tema.'

test('a title line too wide for the phone says so under its field', async () => {
  renderPage('Sviluppatrice.')
  fireEvent.click(screen.getByText('Hero della home'))

  expect(await screen.findByText(TOO_WIDE)).toBeDefined()
  expect(
    screen.getByLabelText('Titolo · riga 2').getAttribute('aria-invalid'),
  ).toBe('true')
  expect(
    screen.getByLabelText('Titolo · riga 1').getAttribute('aria-invalid'),
  ).not.toBe('true')
})

test('it is saved, but the checks count it as a block', async () => {
  renderPage('Sviluppatrice.')

  expect(await screen.findByText('Nessun avviso, un blocco')).toBeDefined()
})

test('publishing is refused while a title line is too wide', async () => {
  renderPage('Sviluppatrice.')
  await screen.findByText('Nessun avviso, un blocco')

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica' }))

  expect(
    await screen.findByText('Pubblicazione bloccata dai controlli'),
  ).toBeDefined()
  expect(mutate).not.toHaveBeenCalled()
})

test('a line that fits the phone is neither marked nor a block', async () => {
  renderPage('Sviluppatore.')
  fireEvent.click(screen.getByText('Hero della home'))

  expect(await screen.findByText('Nessun avviso, nessun blocco')).toBeDefined()
  expect(screen.queryByText(TOO_WIDE)).toBeNull()
})

test('a measure that fails is said, not taken for a pass', async () => {
  measuring.isFailing = true
  renderPage('Sviluppatrice.')

  expect(
    await screen.findByText(
      'Non riesco a misurare il titolo per il telefono: ricarica la pagina.',
    ),
  ).toBeDefined()
})

test('a wider headings font in Tema makes a line that fitted a block', async () => {
  const queryClient = renderPage('Sviluppatore.')
  expect(await screen.findByText('Nessun avviso, nessun blocco')).toBeDefined()

  act(() => {
    queryClient.setQueryData(appearanceDraftQueryOptions().queryKey, {
      ...APPEARANCE,
      fields: {
        ...APPEARANCE.fields,
        theme: {
          ...APPEARANCE.fields.theme,
          fonts: { ...APPEARANCE.fields.theme.fonts, heading: WIDER_FAMILY },
        },
      },
    })
  })

  expect(await screen.findByText('Nessun avviso, un blocco')).toBeDefined()
})

test('«Sviluppatrice.» typed in line 2 saves, is marked and blocks Pubblica through Controlli', async () => {
  mutate.mockResolvedValue({ savedAt: Date.now() })
  const queryClient = renderPage('Engineer.')
  fireEvent.click(screen.getByText('Hero della home'))
  await screen.findByText('Nessun avviso, nessun blocco')

  fireEvent.change(screen.getByLabelText('Titolo · riga 2'), {
    target: { value: 'Sviluppatrice.' },
  })

  // The draft text is what the preview and the row show.
  expect(screen.getByText('Sviluppatrice.')).toBeDefined()
  expect(
    screen.getByText('«Software Sviluppatrice.» · disponibile'),
  ).toBeDefined()
  expect(screen.getByText(TOO_WIDE)).toBeDefined()
  // A Controlli block, not a field error: nothing is held back from saving.
  expect(
    screen.queryByText('Non salvato: correggi il campo segnato'),
  ).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  await vi.waitFor(() => {
    expect(mutate).toHaveBeenCalledWith({
      edit: {
        collection: 'profile',
        key: 'main',
        localeEdit: { locale: 'it', content: { titleLine2: 'Sviluppatrice.' } },
      },
    })
  })

  // The saved draft comes back from the server.
  act(() => {
    queryClient.setQueryData(
      profileDraftQueryOptions('it').queryKey,
      toProfileDraft('Sviluppatrice.'),
    )
  })
  expect(await screen.findByText('Nessun avviso, un blocco')).toBeDefined()
  mutate.mockClear()
  fireEvent.click(screen.getByRole('button', { name: 'Pubblica' }))
  expect(
    await screen.findByText('Pubblicazione bloccata dai controlli'),
  ).toBeDefined()
  expect(mutate).not.toHaveBeenCalled()
})
