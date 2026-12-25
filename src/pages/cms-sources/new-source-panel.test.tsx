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

afterEach(cleanup)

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

test('a missing unit is said where a missing label is', async () => {
  const onCreateMetric = vi.fn<CreateMetric>(() =>
    Promise.resolve({
      kind: 'rejected',
      problems: [{ kind: 'empty-label' }, { kind: 'empty-unit' }],
    }),
  )
  renderPanel(onCreateMetric)

  fireEvent.click(screen.getByRole('button', { name: 'Crea fonte' }))

  const label = await screen.findByText('Scrivi cosa misura.')
  const unit = screen.getByText('Scrivi cosa conta il numero.')
  // The same notice, one box after the label's.
  expect(unit.outerHTML).toBe(
    label.outerHTML.replace(
      'Scrivi cosa misura.',
      'Scrivi cosa conta il numero.',
    ),
  )
  expect(
    label.compareDocumentPosition(unit) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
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

test('a half-written source is found again, and Annulla gives it up', () => {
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
