// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { NewSourcePanel } from './new-source-panel'
import { EMPTY_NEW_SOURCE_FORM } from './to-metric-definition-from-form'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

type CreateMetric = Parameters<typeof NewSourcePanel>[0]['onCreateMetric']

function renderPanel(onCreateMetric: CreateMetric) {
  const onClose = vi.fn()
  render(<NewSourcePanel onClose={onClose} onCreateMetric={onCreateMetric} />)
  return { onClose }
}

function fillText(name: RegExp, value: string) {
  fireEvent.change(screen.getByRole('textbox', { name }), {
    target: { value },
  })
}

test('an npm source is created from the form and the panel closes', async () => {
  const onCreateMetric = vi.fn<CreateMetric>(() =>
    Promise.resolve({ kind: 'created' }),
  )
  const { onClose } = renderPanel(onCreateMetric)

  fillText(/Chiave/, 'sdk-downloads')
  fillText(/Cosa misura/, 'download/anno SDK')
  fillText(/Unità/, ' download ')
  fillText(/Pacchetto npm/, '@a-cube-io/ereceipts-js-sdk')
  fireEvent.click(screen.getByRole('button', { name: 'Crea fonte' }))

  await waitFor(() => {
    expect(onClose).toHaveBeenCalled()
  })
  expect(onCreateMetric).toHaveBeenCalledWith({
    key: 'sdk-downloads',
    label: 'download/anno SDK',
    unit: 'download',
    format: 'count',
    source: {
      kind: 'npm',
      packageName: '@a-cube-io/ereceipts-js-sdk',
      cadence: 'daily',
    },
  })
})

test('a refused source shows each problem and stays open', async () => {
  const onCreateMetric = vi.fn<CreateMetric>(() =>
    Promise.resolve({
      kind: 'rejected',
      problems: [{ kind: 'key-taken' }, { kind: 'invalid-package' }],
    }),
  )
  const { onClose } = renderPanel(onCreateMetric)

  fireEvent.click(screen.getByRole('button', { name: 'Crea fonte' }))

  expect(await screen.findByText('Questa chiave esiste già.')).toBeDefined()
  expect(screen.getByText('Nome di pacchetto npm non valido.')).toBeDefined()
  expect(onClose).not.toHaveBeenCalled()
})

/** The CMS is a phone at and under 820px: every width query matches. */
function showAs(isPhone: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: isPhone,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

const refuse = (...kinds: ('empty-label' | 'empty-unit' | 'key-taken')[]) =>
  vi.fn<CreateMetric>(() =>
    Promise.resolve({
      kind: 'rejected',
      problems: kinds.map((kind) => ({ kind })),
    }),
  )

/** What the field says under it: the text its input is described by. */
function toFieldMessage(name: RegExp) {
  const input = screen.getByRole('textbox', { name })
  return (input.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')
    .trim()
}

const UNIT_HINT = 'Va dopo il numero, nel titolo della fonte: «9.987 download».'

for (const [shape, isPhone] of [
  ['desktop', false],
  ['phone', true],
] as const) {
  test(`on ${shape} an empty label and unit are said under their fields, the key in the box`, async () => {
    showAs(isPhone)
    renderPanel(refuse('empty-label', 'empty-unit', 'key-taken'))

    fireEvent.click(screen.getByRole('button', { name: 'Crea fonte' }))

    expect(await screen.findByText('Questa chiave esiste già.')).toBeDefined()
    const label = screen.getByRole('textbox', { name: /Cosa misura/ })
    const unit = screen.getByRole('textbox', { name: /Unità/ })
    expect(label.getAttribute('aria-invalid')).toBe('true')
    expect(unit.getAttribute('aria-invalid')).toBe('true')
    expect(toFieldMessage(/Cosa misura/)).toContain('Scrivi cosa misura.')
    // One message under a field: the error takes the help's place.
    expect(toFieldMessage(/Unità/)).toContain('Scrivi cosa conta il numero.')
    expect(toFieldMessage(/Unità/)).not.toContain(UNIT_HINT)
    expect(screen.queryByText(UNIT_HINT)).toBeNull()
    // Said once, under the field: not again in the box at the top.
    expect(screen.getAllByText('Scrivi cosa misura.')).toHaveLength(1)
    expect(screen.getAllByText('Scrivi cosa conta il numero.')).toHaveLength(1)
    expect(document.activeElement).toBe(label)
  })
}

test('the focus goes to the first field refused', async () => {
  renderPanel(refuse('empty-unit'))

  fireEvent.click(screen.getByRole('button', { name: 'Crea fonte' }))

  const unit = screen.getByRole('textbox', { name: /Unità/ })
  await waitFor(() => {
    expect(document.activeElement).toBe(unit)
  })
  expect(
    screen
      .getByRole('textbox', { name: /Cosa misura/ })
      .getAttribute('aria-invalid'),
  ).not.toBe('true')
})

test('a field written again drops its error and the unit gets its help back', async () => {
  renderPanel(refuse('empty-label', 'empty-unit'))
  fireEvent.click(screen.getByRole('button', { name: 'Crea fonte' }))
  await screen.findByText('Scrivi cosa conta il numero.')

  fillText(/Cosa misura/, 'download/anno SDK')
  fillText(/Unità/, 'download')

  expect(screen.queryByText('Scrivi cosa misura.')).toBeNull()
  expect(screen.queryByText('Scrivi cosa conta il numero.')).toBeNull()
  expect(
    screen.getByRole('textbox', { name: /Unità/ }).getAttribute('aria-invalid'),
  ).not.toBe('true')
  expect(toFieldMessage(/Unità/)).toBe(UNIT_HINT)
})

test('a lost connection says the source was not saved', async () => {
  const onCreateMetric = vi.fn<CreateMetric>(() =>
    Promise.reject(new Error('connection lost')),
  )
  renderPanel(onCreateMetric)

  fireEvent.click(screen.getByRole('button', { name: 'Crea fonte' }))

  expect(await screen.findByText('Fonte non salvata. Riprova.')).toBeDefined()
})

test('the panel says what the other kinds would ask', () => {
  renderPanel(vi.fn<CreateMetric>())

  expect(screen.getByText('Cosa cambia con gli altri tipi')).toBeDefined()
  expect(screen.getByText('Testo della ricerca, uso del token')).toBeDefined()
  expect(screen.queryByText('Nome del pacchetto')).toBeNull()
})

test('the fields a source cannot do without say so to a screen reader', () => {
  renderPanel(vi.fn())

  expect(
    screen.getByLabelText(/Cosa misura/).getAttribute('aria-required'),
  ).toBe('true')
})

test('a half-written source is found again, and «Scarta» after Annulla gives it up', async () => {
  const onKeepForm = vi.fn()
  render(
    <NewSourcePanel
      keptForm={{ ...EMPTY_NEW_SOURCE_FORM, label: 'Bozza' }}
      onKeepForm={onKeepForm}
      onClose={vi.fn()}
      onCreateMetric={vi.fn()}
    />,
  )

  expect(screen.getByDisplayValue('Bozza')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))
  fireEvent.click(
    await screen.findByRole('button', { name: 'Scarta la fonte' }),
  )

  expect(onKeepForm).toHaveBeenLastCalledWith(undefined)
})

test('the unit comes right after what the source measures, with where it goes', () => {
  renderPanel(vi.fn())

  const fields = screen.getAllByRole('textbox')
  const measured = fields.indexOf(
    screen.getByRole('textbox', { name: /Cosa misura/ }),
  )
  expect(fields[measured + 1]).toBe(
    screen.getByRole('textbox', { name: /Unità/ }),
  )
  expect(
    screen.getByText(
      'Va dopo il numero, nel titolo della fonte: «9.987 download».',
    ),
  ).toBeDefined()
})
