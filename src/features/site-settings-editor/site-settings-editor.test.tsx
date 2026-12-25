// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import type { DraftFinding } from '../../entities/release/draft-checks'
import {
  SITE_SETTINGS_CONTENT,
  SITE_SETTINGS_FIELDS,
  SITE_SETTINGS_LIMITS,
} from '../../entities/site-settings/site-settings.fixture'
import type { SiteSettingsEdit } from '../../entities/site-settings/site-settings-draft'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import type { ImageChoices, SeoAssistRequest } from './seo-types'
import { SiteSettingsEditor } from './site-settings-editor'

afterEach(cleanup)
runWithoutWebAnimations()

const page = { title: 'Anders Planck', description: '' }
const BUILT_IN = {
  labels: {
    projects: 'Lavori',
    notes: 'Note',
    careerPath: 'Percorso',
    cv: 'CV · PDF',
  },
  seo: {
    home: page,
    projects: { ...page, description: 'Quello che ho costruito.' },
    careerPath: page,
    notes: page,
    project: page,
    note: page,
    notFound: page,
  },
}

function renderEditor(
  props: {
    imageChoices?: ImageChoices
    renderAssistant?: (request: SeoAssistRequest) => ReactNode
    initialContent?: typeof SITE_SETTINGS_CONTENT
    initialFields?: typeof SITE_SETTINGS_FIELDS
    findings?: DraftFinding[]
  } = {},
) {
  const onEdit = vi.fn()
  render(
    <SiteSettingsEditor
      labelHold={{ held: {}, onHeldChange: () => undefined }}
      initialFields={SITE_SETTINGS_FIELDS}
      initialContent={SITE_SETTINGS_CONTENT}
      builtIn={BUILT_IN}
      localeName="italiano"
      limits={SITE_SETTINGS_LIMITS}
      imageChoices={{ kind: 'ready', choices: [] }}
      findings={[]}
      isCvMissing
      isPublishable
      onPublish={() => Promise.resolve(true)}
      onEdit={onEdit}
      {...props}
    />,
  )
  return onEdit
}

test('the editor shows its three sections, and the missing CV', () => {
  renderEditor()

  const titles = screen
    .getAllByRole('heading', { level: 2 })
    .map((heading) => heading.textContent)
  expect(titles).toEqual(['Menu principale', 'SEO per pagina', 'Sito'])
  expect(screen.getByText('Nessun CV')).toBeDefined()
})

/** Opens a row; its name starts with its title. */
function openRow(title: string) {
  fireEvent.click(
    screen.getByRole('button', { name: new RegExp(`^${title}.`) }),
  )
}

const handle = (item: string) =>
  screen.getByRole('button', { name: new RegExp(`^Sposta ${item}:`) })

function moveDown(element: HTMLElement) {
  fireEvent.keyDown(element, { key: 'ArrowDown' })
}

test('moving a menu item hands only the menu to the autosave', () => {
  const onEdit = renderEditor()

  moveDown(handle('Lavori'))

  expect(onEdit).toHaveBeenCalledWith({
    fields: {
      menu: [
        SITE_SETTINGS_FIELDS.menu[1],
        SITE_SETTINGS_FIELDS.menu[0],
        SITE_SETTINGS_FIELDS.menu[2],
      ],
    },
  })
})

test('the menu shows the new order after a move', () => {
  renderEditor()

  moveDown(handle('Lavori'))

  expect(handle('Lavori').getAttribute('aria-label')).toContain('2 di 3')
})

test('a renamed menu item is saved for the language, the built-in is not', () => {
  const onEdit = renderEditor()
  const input = screen.getByLabelText('Nome nel menu · Lavori')

  fireEvent.change(input, { target: { value: 'Progetti' } })
  fireEvent.change(input, { target: { value: 'Lavori' } })

  expect(
    onEdit.mock.calls.map(
      ([edit]) => (edit as SiteSettingsEdit).content?.labels?.projects,
    ),
  ).toEqual(['Progetti', ''])
})

test('a menu word past the limit is held back, said under its row', () => {
  const onEdit = vi.fn()
  const onHeldLabelChange = vi.fn()
  const long = 'Percorso: esperienze, formazione e lingue parlate'
  render(
    <SiteSettingsEditor
      labelHold={{
        held: { careerPath: long },
        onHeldChange: onHeldLabelChange,
      }}
      initialFields={SITE_SETTINGS_FIELDS}
      initialContent={SITE_SETTINGS_CONTENT}
      builtIn={BUILT_IN}
      localeName="italiano"
      limits={SITE_SETTINGS_LIMITS}
      imageChoices={{ kind: 'ready', choices: [] }}
      findings={[]}
      isCvMissing
      isPublishable
      onPublish={() => Promise.resolve(true)}
      onEdit={onEdit}
    />,
  )
  const input = screen.getByLabelText<HTMLInputElement>(
    'Nome nel menu · Percorso',
  )

  expect(input.value).toBe(long)
  expect(screen.getByText('49 di 40 caratteri: accorcia di 9.').id).toBeTruthy()
  expect(input.getAttribute('aria-describedby')).toContain(
    screen.getByText('49 di 40 caratteri: accorcia di 9.').id,
  )

  fireEvent.change(input, { target: { value: `${long}!` } })

  expect(onHeldLabelChange).toHaveBeenLastCalledWith('careerPath', `${long}!`)
  expect(onEdit).not.toHaveBeenCalled()
})

test('typing a SEO title hands the SEO content to the autosave', () => {
  const onEdit = renderEditor()

  openRow('Home')
  fireEvent.change(screen.getByLabelText('Titolo'), {
    target: { value: 'Ciao' },
  })

  expect(onEdit).toHaveBeenCalledWith({
    content: {
      seo: {
        ...SITE_SETTINGS_CONTENT.seo,
        home: { ...SITE_SETTINGS_CONTENT.seo.home, title: 'Ciao' },
      },
    },
  })
  expect(screen.getByLabelText<HTMLInputElement>('Titolo').value).toBe('Ciao')
})

test('turning on a language hands the whole locales to the autosave', () => {
  const onEdit = renderEditor()

  openRow('Lingue')
  fireEvent.click(screen.getByRole('switch', { name: 'Français' }))

  expect(onEdit).toHaveBeenCalledWith({
    fields: { locales: { en: true, fr: true, de: false } },
  })
})

test.each([
  ['Sitemap automatica', { isSitemapEnabled: false }],
  ['Dati strutturati «Person» nella home', { isPersonDataEnabled: false }],
])('switching off “%s” hands it to the autosave', (name, fields) => {
  const onEdit = renderEditor()

  openRow('Indicizzazione')
  fireEvent.click(screen.getByRole('switch', { name }))

  expect(onEdit).toHaveBeenCalledWith({ fields })
})

test('a redirect typed survives another row, and is saved once added', () => {
  const onEdit = renderEditor()

  openRow('Indirizzi cambiati')
  fireEvent.change(screen.getByLabelText('Vecchio indirizzo'), {
    target: { value: '/a' },
  })
  openRow('Lingue')
  openRow('Indirizzi cambiati')
  fireEvent.change(screen.getByLabelText('Nuovo indirizzo'), {
    target: { value: '/b' },
  })
  expect(onEdit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi' }))

  expect(onEdit).toHaveBeenCalledWith({
    fields: {
      redirects: [
        ...SITE_SETTINGS_FIELDS.redirects,
        { from: '/a', to: '/b', status: 301 },
      ],
    },
  })
})

test.each([
  ['loading', 'Caricamento di Media…'],
  ['failed', 'Nessuna immagine'],
] as const)('while Media is %s no image can be chosen', (kind, words) => {
  renderEditor({ imageChoices: { kind } })
  openRow('Home')

  const selector = screen.getByRole('combobox', { name: 'Immagine' })
  expect(
    selector.hasAttribute('disabled') ||
      selector.getAttribute('aria-disabled') === 'true',
  ).toBe(true)
  expect(selector.textContent).toContain(words)
})

test('the assistant is offered only where the site has words to write from', () => {
  const renderAssistant = vi.fn(() => null)
  renderEditor({ renderAssistant })

  openRow('Progetto')
  expect(renderAssistant).not.toHaveBeenCalled()

  openRow('Home')
  expect(renderAssistant).toHaveBeenCalledWith(
    expect.objectContaining({ page: 'home', part: 'title' }),
  )
})

test('with none written the preview shows the description the page uses', () => {
  renderEditor()

  openRow('Lavori')
  expect(screen.getByText('Quello che ho costruito.')).toBeDefined()

  openRow('404')
  // Said as the page's words; their colour is checked against the board
  // (cms-navigazione-fidelity, Navigazione 404).
  expect(
    screen.getByText(
      'Senza descrizione Google sceglie una frase dalla pagina.',
    ),
  ).toBeDefined()
})

test('the CV switch is described by what the button does', () => {
  renderEditor()

  const described = screen
    .getByRole('switch', { name: 'Mostra il bottone a destra' })
    .getAttribute('aria-describedby')
    ?.split(' ')
    .map((id) => document.getElementById(id)?.textContent)

  expect(described).toContain('Porta al CV indicato in Profilo.')
})

test('each SEO row says whether the page has an image', () => {
  renderEditor({
    initialContent: {
      ...SITE_SETTINGS_CONTENT,
      seo: {
        ...SITE_SETTINGS_CONTENT.seo,
        home: { title: '', description: '', ogMediaId: 'media-1' },
        projects: { title: '', description: '', ogMediaId: null },
      },
    },
  })

  expect(
    screen.getByRole('button', { name: /^Home .*con immagine/ }),
  ).toBeDefined()
  expect(
    screen.getByRole('button', { name: /^Lavori .*senza immagine/ }),
  ).toBeDefined()
})

test.each([
  ['title', 'Titolo'],
  ['description', 'Descrizione'],
])(
  'an accepted %s is in its field, and typing goes on from it',
  (part, label) => {
    renderEditor({
      renderAssistant: (request) => (
        <button
          type="button"
          onClick={() => {
            request.onApply('Proposta')
          }}
        >
          Accetta {request.part}
        </button>
      ),
    })
    openRow('Home')
    const field = () =>
      screen.getByRole<HTMLInputElement>('textbox', { name: label })

    fireEvent.click(screen.getByRole('button', { name: `Accetta ${part}` }))
    expect(field().value).toBe('Proposta')
    fireEvent.change(field(), { target: { value: 'Proposta!' } })

    expect(field().value).toBe('Proposta!')
  },
)

/** A publish finding on the old address of the first redirect. */
const toLiveFinding = (address: string): DraftFinding => ({
  collection: 'siteSettings',
  key: 'site',
  rule: 'redirect-live',
  field: 'redirects.0.from',
  address,
  severity: 'block',
  locale: null,
  message: 'A page of the site answers at this address',
})

const COVERING = {
  ...SITE_SETTINGS_FIELDS,
  redirects: [
    { from: '/note/review-agenti', to: '/note', status: 301 as const },
  ],
}

test('a redirect that breaks a rule is counted, and said under its row', () => {
  renderEditor({
    initialFields: COVERING,
    findings: [toLiveFinding('/note/review-agenti')],
  })

  expect(screen.getByText('2 fissi, 1 tuo con un errore')).toBeDefined()
  openRow('Indirizzi cambiati')
  expect(
    screen.getByText(
      'È una pagina online: questo indirizzo la coprirebbe. Eliminalo.',
    ),
  ).toBeDefined()
})

test('a finding on an address no longer written is not shown', () => {
  renderEditor({ initialFields: COVERING, findings: [toLiveFinding('/prima')] })

  expect(screen.getByText('2 fissi, 1 tuo')).toBeDefined()
})
