// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from 'vitest'

import { LeaveGuardProvider } from '../../entities/draft/leave-guard'
import { AUTOSAVE_DELAY_MS } from '../../entities/draft/use-draft-autosave'
import {
  type EditableNote,
  noteDraftQueryOptions,
} from '../../entities/note/note-draft'
import { EDITABLE_NOTE } from '../../entities/note/note-draft.fixture'
import { SignOutButton } from '../../features/owner-auth/sign-out-button'
import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { CmsNotePage } from './cms-note-page'

const mutation = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => mutation }))
const signOut = vi.hoisted(() => vi.fn())
vi.mock('@convex-dev/auth/react', () => ({
  useAuthActions: () => ({ signOut }),
}))
vi.mock('../../features/ai-assist/ai-assist', () => ({
  AiAssist: () => null,
}))

const NOTE_KEY = 'note-review'

// happy-dom rejects the `finished` promise of the animations the locale
// switch (SegmentedControl) cancels on unmount, and nothing handles it there.
// Without Web Animations the control does not animate.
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
  vi.useFakeTimers({ shouldAdvanceTime: true })
  mutation.mockReset()
  mutation.mockResolvedValue({
    savedAt: EDITABLE_NOTE.savedAt + 1,
    conflicts: [],
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  setNetwork(true)
})

function renderEditor(draft: EditableNote | null, otherLocale?: 'en') {
  const queryClient = new QueryClient()
  const { queryKey } = noteDraftQueryOptions(NOTE_KEY, 'it')
  queryClient.setQueryData(queryKey, draft)
  if (otherLocale !== undefined) {
    queryClient.setQueryData(
      noteDraftQueryOptions(NOTE_KEY, otherLocale).queryKey,
      draft,
    )
  }
  // Inside the CMS's guard, beside «Esci», as the shell renders every screen.
  const { router } = renderAtPath(
    <LeaveGuardProvider>
      <CmsNotePage noteKey={NOTE_KEY} />
      <SignOutButton />
    </LeaveGuardProvider>,
    `/cms/note/${NOTE_KEY}`,
    queryClient,
  )
  return {
    router,
    saveElsewhere: (next: EditableNote) =>
      act(async () => {
        queryClient.setQueryData(queryKey, next)
        await vi.advanceTimersByTimeAsync(1)
      }),
  }
}

async function open(name: 'Impostazioni' | 'Pubblica') {
  fireEvent.click(await screen.findByRole('button', { name }))
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

async function pause() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })
}

function isDisabled(element: HTMLElement) {
  return (
    element.hasAttribute('disabled') ||
    element.getAttribute('aria-disabled') === 'true'
  )
}

test('the editor opens the draft, with its structure and checks in the panel', async () => {
  renderEditor(EDITABLE_NOTE)

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Cosa cerco nel codice di un agente',
    }),
  ).toBeDefined()
  expect(screen.getByText('Bozza')).toBeDefined()
  await open('Impostazioni')
  expect(screen.getByText('1 min · 6 parole')).toBeDefined()
  expect(screen.getByText('Il metodo')).toBeDefined()
  await open('Pubblica')
  expect(
    screen.getByText('Nessun problema: la nota si può pubblicare.'),
  ).toBeDefined()
})

test('"Anteprima" shows the saved draft in place of the fields', async () => {
  renderEditor(EDITABLE_NOTE)

  fireEvent.click(await screen.findByRole('radio', { name: 'Anteprima' }))

  expect(
    screen.getByRole('heading', { level: 2, name: 'Il metodo' }),
  ).toBeDefined()
  expect(screen.queryByLabelText('Testo in Markdown')).toBeNull()
})

test('typing saves the edit of this note and locale after a pause', async () => {
  renderEditor(EDITABLE_NOTE)
  await open('Impostazioni')

  type('Slug', 'nuovo-slug')
  type('Indirizzo in questa lingua', 'first-note')
  await pause()

  expect(mutation).toHaveBeenCalledWith({
    key: NOTE_KEY,
    fields: { slug: 'nuovo-slug' },
    localeEdit: { locale: 'it', content: { seoSlug: 'first-note' } },
  })
})

test('a refused slug holds back only itself: the rest is saved and usable', async () => {
  renderEditor(EDITABLE_NOTE)
  await open('Impostazioni')

  type('Slug', 'Non Va')
  type('Indirizzo in questa lingua', 'first-note')
  await pause()

  expect(mutation).toHaveBeenCalledExactlyOnceWith({
    key: NOTE_KEY,
    localeEdit: { locale: 'it', content: { seoSlug: 'first-note' } },
  })
  expect(
    screen.getAllByText('Non salvato: correggi il campo segnato'),
  ).not.toHaveLength(0)
  expect(screen.queryByText(/per salvare/)).toBeNull()
  expect(isDisabled(screen.getByRole('radio', { name: 'EN' }))).toBe(false)
  await open('Pubblica')
  expect(isDisabled(screen.getByRole('button', { name: 'Pubblica ora' }))).toBe(
    false,
  )
})

test('a refused slug stays, marked, in another language', async () => {
  renderEditor(EDITABLE_NOTE, 'en')
  await open('Impostazioni')

  type('Slug', 'Non Va')
  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  await open('Impostazioni')

  const slug = screen.getByLabelText('Slug')
  expect(slug).toHaveProperty('value', 'Non Va')
  expect(slug.getAttribute('aria-invalid')).toBe('true')
})

test('a new note’s slug fills itself from the title', async () => {
  renderEditor({
    ...EDITABLE_NOTE,
    fields: { ...EDITABLE_NOTE.fields, slug: '' },
    content: { ...EDITABLE_NOTE.content, title: '' },
  })
  await screen.findByLabelText('Titolo')

  type('Titolo', 'Il metodo, già provato')
  await open('Impostazioni')

  expect(screen.getByLabelText('Slug')).toHaveProperty(
    'value',
    'il-metodo-gia-provato',
  )
  await pause()
  expect(mutation).toHaveBeenCalledWith({
    key: NOTE_KEY,
    fields: { slug: 'il-metodo-gia-provato' },
    localeEdit: {
      locale: 'it',
      content: { title: 'Il metodo, già provato' },
      seen: { title: '' },
    },
  })
})

test('text typed just before closing the panel is kept and saved', async () => {
  renderEditor(EDITABLE_NOTE)
  await open('Impostazioni')

  type('Slug', 'nuovo-slug')
  fireEvent.click(screen.getByRole('button', { name: /Chiudi/ }))
  await open('Impostazioni')

  expect(screen.getByLabelText('Slug')).toHaveProperty('value', 'nuovo-slug')
  await pause()
  expect(mutation).toHaveBeenCalledWith({
    key: NOTE_KEY,
    fields: { slug: 'nuovo-slug' },
  })
})

test('a text saved elsewhere shows, and is not typed over by an old one', async () => {
  const { saveElsewhere } = renderEditor(EDITABLE_NOTE)
  await screen.findByLabelText('Titolo')

  type('Sintesi', 'La mia sintesi')
  await saveElsewhere({
    ...EDITABLE_NOTE,
    savedAt: EDITABLE_NOTE.savedAt + 5,
    content: { ...EDITABLE_NOTE.content, title: 'Titolo nuovo' },
  })

  expect(screen.getByLabelText('Titolo')).toHaveProperty(
    'value',
    'Titolo nuovo',
  )
  expect(screen.getByLabelText('Sintesi')).toHaveProperty(
    'value',
    'La mia sintesi',
  )
})

test('publishing and switching language wait until every edit is saved', async () => {
  renderEditor(EDITABLE_NOTE)
  await open('Pubblica')

  type('Sintesi', 'Nuova sintesi')
  expect(isDisabled(screen.getByRole('button', { name: 'Pubblica ora' }))).toBe(
    true,
  )
  expect(isDisabled(screen.getByRole('radio', { name: 'EN' }))).toBe(true)
  await pause()

  expect(isDisabled(screen.getByRole('button', { name: 'Pubblica ora' }))).toBe(
    false,
  )
})

test('what the checks found is counted in the header and worded in the panel', async () => {
  renderEditor({
    ...EDITABLE_NOTE,
    content: { ...EDITABLE_NOTE.content, title: '' },
    findings: [
      {
        rule: 'free-numeral',
        severity: 'block',
        field: 'body',
        locale: 'it',
        message: 'Free number "3"',
        collection: 'note',
        key: NOTE_KEY,
      },
    ],
  })

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Nota senza titolo' }),
  ).toBeDefined()
  expect(
    screen.getByText(/ · 1 blocco$/, { selector: '[role=status]' }),
  ).toBeDefined()
  await open('Pubblica')
  expect(
    screen.getByText(
      'C’è un numero scritto a mano: usa un riferimento {{m:chiave}}.',
    ),
  ).toBeDefined()
  expect(screen.getByText('Blocco · Testo · italiano')).toBeDefined()
})

const NO_SUMMARY = {
  rule: 'note-summary',
  severity: 'block',
  field: 'summary',
  locale: 'it',
  message: '',
  collection: 'note',
  key: NOTE_KEY,
} as const

const NO_TITLE = { ...NO_SUMMARY, rule: 'note-title', field: 'title' } as const

/** A note whose Italian summary is missing, as the checks say. */
const NOTE_WITHOUT_SUMMARY = {
  ...EDITABLE_NOTE,
  content: { ...EDITABLE_NOTE.content, summary: '' },
  findings: [NO_SUMMARY],
}

/** A note whose Italian title is missing, as the checks say. */
const NOTE_WITHOUT_TITLE = {
  ...EDITABLE_NOTE,
  content: { ...EDITABLE_NOTE.content, title: '' },
  findings: [NO_TITLE],
}

/** A note with neither title nor summary in Italian. */
const NOTE_WITHOUT_TITLE_OR_SUMMARY = {
  ...NOTE_WITHOUT_SUMMARY,
  content: { ...NOTE_WITHOUT_SUMMARY.content, title: '' },
  findings: [NO_TITLE, NO_SUMMARY],
}

test('a missing summary is named as the editor names the field', async () => {
  renderEditor(NOTE_WITHOUT_SUMMARY)
  await screen.findByRole('button', { name: 'Pubblica' })

  await open('Pubblica')
  expect(screen.getByText('Blocco · Sintesi · italiano')).toBeDefined()
})

test('a note the checks stop says why above «Pubblica ora», until fixed', async () => {
  const blocked = NOTE_WITHOUT_SUMMARY
  const { saveElsewhere } = renderEditor(blocked)
  mutation.mockResolvedValue({ status: 'blocked', findings: [NO_SUMMARY] })
  await open('Pubblica')

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  const notice = await screen.findByText(/1 blocco:/)
  expect(notice.closest('[role=alert]')?.textContent).toBe(
    'Pubblicazione bloccata dai controlli. 1 blocco: manca la sintesi · italiano.',
  )
  await saveElsewhere({ ...blocked, findings: [] })
  expect(screen.queryByText(/1 blocco:/)).toBeNull()
  expect(screen.queryByText(/Pubblicazione bloccata/)).toBeNull()
})

test('with two blocks the notice counts both and says each', async () => {
  renderEditor(NOTE_WITHOUT_TITLE_OR_SUMMARY)
  mutation.mockResolvedValue({ status: 'blocked', findings: [NO_TITLE] })
  await open('Pubblica')

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  const notice = await screen.findByText(/2 blocchi:/)
  // The live checks, not only what the answer named.
  expect(notice.closest('[role=alert]')?.textContent).toBe(
    'Pubblicazione bloccata dai controlli. 2 blocchi: manca il titolo · italiano. Manca la sintesi · italiano.',
  )
})

test.each([
  {
    blocked: NOTE_WITHOUT_SUMMARY,
    finding: NO_SUMMARY,
    label: 'Sintesi',
    message: 'Manca la sintesi: senza, la nota non si pubblica.',
  },
  {
    blocked: NOTE_WITHOUT_TITLE,
    finding: NO_TITLE,
    label: 'Titolo',
    message: 'Manca il titolo: senza, la nota non si pubblica.',
  },
])(
  'a $label the checks stop is marked under the field, until fixed',
  async ({ blocked, finding, label, message }) => {
    const { saveElsewhere } = renderEditor(blocked)
    mutation.mockResolvedValue({ status: 'blocked', findings: [finding] })
    await open('Pubblica')
    const field = screen.getByLabelText(label)
    expect(field.getAttribute('aria-invalid')).not.toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

    expect(await screen.findByText(message)).toBeDefined()
    expect(field.getAttribute('aria-invalid')).toBe('true')
    await saveElsewhere({ ...blocked, findings: [] })
    expect(field.getAttribute('aria-invalid')).not.toBe('true')
    expect(screen.queryByText(/senza, la nota non si pubblica/)).toBeNull()
  },
)

test('the row of a missing summary leads to its field', async () => {
  renderEditor(NOTE_WITHOUT_SUMMARY)
  await open('Pubblica')

  fireEvent.click(screen.getByRole('button', { name: /Manca la sintesi/ }))

  await vi.waitFor(() => {
    expect(document.activeElement).toBe(screen.getByLabelText('Sintesi'))
  })
  expect(screen.queryByRole('button', { name: 'Pubblica ora' })).toBeNull()
})

test.each([
  { note: NOTE_WITHOUT_SUMMARY, row: /Manca la sintesi/, label: 'Sintesi' },
  { note: NOTE_WITHOUT_TITLE, row: /Manca il titolo/, label: 'Titolo' },
])(
  'from «Anteprima» the row of a missing $label brings its field back',
  async ({ note, row, label }) => {
    renderEditor(note)
    fireEvent.click(await screen.findByRole('radio', { name: 'Anteprima' }))
    await open('Pubblica')

    fireEvent.click(screen.getByRole('button', { name: row }))

    await vi.waitFor(() => {
      expect(document.activeElement).toBe(screen.getByLabelText(label))
    })
    expect(screen.queryByRole('button', { name: 'Pubblica ora' })).toBeNull()
    expect(screen.getByLabelText('Sintesi')).toBeDefined()
  },
)

test('with title and summary missing, each row leads to its own field', async () => {
  renderEditor(NOTE_WITHOUT_TITLE_OR_SUMMARY)
  await open('Pubblica')
  fireEvent.click(screen.getByRole('button', { name: /Manca il titolo/ }))
  await vi.waitFor(() => {
    expect(document.activeElement).toBe(screen.getByLabelText('Titolo'))
  })

  await open('Pubblica')
  fireEvent.click(screen.getByRole('button', { name: /Manca la sintesi/ }))

  await vi.waitFor(() => {
    expect(document.activeElement).toBe(screen.getByLabelText('Sintesi'))
  })
})

test('a title missing in another language leads nowhere', async () => {
  renderEditor({ ...EDITABLE_NOTE, findings: [{ ...NO_TITLE, locale: 'en' }] })
  await open('Pubblica')

  expect(screen.getByText('Blocco · Titolo · inglese')).toBeDefined()
  expect(screen.queryByRole('button', { name: /Manca il titolo/ })).toBeNull()
})

test('an unknown note key says the note does not exist', async () => {
  renderEditor(null)

  expect(await screen.findByText('Questa nota non esiste')).toBeDefined()
})

test('leaving the screen saves what was just typed', async () => {
  renderEditor(EDITABLE_NOTE)
  await screen.findByRole('button', { name: 'Impostazioni' })

  type('Titolo', 'Scritto appena prima di uscire')
  cleanup()

  expect(JSON.stringify(mutation.mock.calls)).toContain(
    'Scritto appena prima di uscire',
  )
})

/** The summary another tab saved at 14:35, while this one typed its own. */
async function typeOverOtherTab(otherLocale?: 'en') {
  mutation.mockResolvedValueOnce({
    savedAt: EDITABLE_NOTE.savedAt + 1,
    conflicts: [
      {
        field: 'summary',
        text: 'Quella dell’altra scheda',
        changedAt: new Date(2026, 11, 22, 14, 35).getTime(),
      },
    ],
  })
  const { router } = renderEditor(EDITABLE_NOTE, otherLocale)
  await screen.findByLabelText('Titolo')
  type('Sintesi', 'La mia sintesi')
  await pause()
  return router
}

async function switchTo(locale: 'IT' | 'EN') {
  fireEvent.click(screen.getByRole('radio', { name: locale }))
  await screen.findByRole('radio', { name: locale, checked: true })
}

test('a summary changed in another tab keeps both texts until one is chosen', async () => {
  await typeOverOtherTab()

  expect(screen.getByLabelText('Sintesi')).toHaveProperty(
    'value',
    'La mia sintesi',
  )
  expect(
    screen.getByText('La sintesi è cambiata in un’altra scheda alle 14:35.'),
  ).toBeDefined()
  expect(
    screen.getByText('Lì dice: «Quella dell’altra scheda»', { exact: false }),
  ).toBeDefined()
  expect(
    screen.getByText('In pausa: scegli quale sintesi tenere'),
  ).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Prendi l’altro' }))
  expect(screen.getByLabelText('Sintesi')).toHaveProperty(
    'value',
    'Quella dell’altra scheda',
  )
  expect(screen.queryByRole('button', { name: 'Tieni il mio' })).toBeNull()
})

test('«Tieni il mio» saves this tab’s summary over the other one', async () => {
  await typeOverOtherTab()

  fireEvent.click(screen.getByRole('button', { name: 'Tieni il mio' }))
  await pause()

  expect(mutation).toHaveBeenLastCalledWith({
    key: NOTE_KEY,
    localeEdit: {
      locale: 'it',
      content: { summary: 'La mia sintesi' },
      seen: { summary: 'Quella dell’altra scheda' },
    },
  })
})

test('both summaries outlive a visit to another language', async () => {
  await typeOverOtherTab('en')

  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
  await screen.findByRole('radio', { name: 'EN', checked: true })
  fireEvent.click(screen.getByRole('radio', { name: 'IT' }))
  await screen.findByRole('radio', { name: 'IT', checked: true })

  expect(screen.getByLabelText('Sintesi')).toHaveProperty(
    'value',
    'La mia sintesi',
  )
  expect(screen.getByRole('button', { name: 'Prendi l’altro' })).toBeDefined()
})

test('with a conflict open nothing is published or scheduled; preview and languages stay', async () => {
  await typeOverOtherTab()

  await open('Pubblica')

  expect(isDisabled(screen.getByRole('button', { name: 'Pubblica ora' }))).toBe(
    true,
  )
  expect(isDisabled(screen.getByRole('button', { name: 'Programma' }))).toBe(
    true,
  )
  expect(isDisabled(screen.getByRole('radio', { name: 'EN' }))).toBe(false)
  expect(isDisabled(screen.getByRole('radio', { name: 'Anteprima' }))).toBe(
    false,
  )
})

test('a conflict in another language still asks before another page', async () => {
  const router = await typeOverOtherTab('en')
  await switchTo('EN')

  await act(async () => {
    void router.navigate({ to: '/cms' })
    await vi.advanceTimersByTimeAsync(1)
  })

  await screen.findByRole('dialog', { name: 'Uscire senza salvare?' })
  expect(router.history.location.pathname).toBe(`/cms/note/${NOTE_KEY}`)
})

/**
 * The summary typed and left at once, before the autosave: the save that
 * leaving sends finds the other tab's summary.
 */
async function typeThenLeaveAtOnce(
  leave: (router: ReturnType<typeof renderEditor>['router']) => void,
) {
  mutation.mockResolvedValueOnce({
    savedAt: EDITABLE_NOTE.savedAt + 1,
    conflicts: [
      {
        field: 'summary',
        text: 'Quella dell’altra scheda',
        changedAt: new Date(2026, 11, 22, 14, 35).getTime(),
      },
    ],
  })
  signOut.mockReset()
  const { router } = renderEditor(EDITABLE_NOTE)
  await screen.findByLabelText('Titolo')
  type('Sintesi', 'La mia sintesi')
  await act(async () => {
    leave(router)
    await vi.advanceTimersByTimeAsync(1)
  })
  return router
}

test('a conflict the leaving save finds asks before another page', async () => {
  const router = await typeThenLeaveAtOnce((at) => {
    at.history.push('/cms')
  })

  await screen.findByRole('dialog', { name: 'Uscire senza salvare?' })
  expect(router.history.location.pathname).toBe(`/cms/note/${NOTE_KEY}`)
})

test('a conflict the leaving save finds asks before «Esci»', async () => {
  await typeThenLeaveAtOnce(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Esci' }))
  })

  await screen.findByRole('dialog', { name: 'Uscire senza salvare?' })
  expect(signOut).not.toHaveBeenCalled()
})

const PAUSED_IN_IT =
  'In IT c’è un testo in pausa: scegli quale tenere, poi pubblica.'

test('a conflict in IT keeps EN from publishing, and EN says where it waits', async () => {
  await typeOverOtherTab('en')
  await switchTo('EN')

  await open('Pubblica')

  expect(isDisabled(screen.getByRole('button', { name: 'Pubblica ora' }))).toBe(
    true,
  )
  expect(isDisabled(screen.getByRole('button', { name: 'Programma' }))).toBe(
    true,
  )
  expect(screen.getByText(PAUSED_IN_IT)).toBeDefined()
})

test('in its own language the conflict is not said again under «Pubblica ora»', async () => {
  await typeOverOtherTab()

  await open('Pubblica')

  expect(screen.queryByText(PAUSED_IN_IT)).toBeNull()
})

test('without the network only the offline note shows under «Pubblica ora»', async () => {
  await typeOverOtherTab('en')
  await switchTo('EN')
  await open('Pubblica')

  act(() => {
    setNetwork(false)
  })

  expect(
    screen.getByText('Senza rete non si pubblica: riprova quando torna.'),
  ).toBeDefined()
  expect(screen.queryByText(PAUSED_IN_IT)).toBeNull()
})
