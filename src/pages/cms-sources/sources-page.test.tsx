// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SOURCES_OVERVIEW } from './sources.fixture'
import { SourcesPage, type SourcesPageProps } from './sources-page'

afterEach(cleanup)

function renderPage(overrides: Partial<SourcesPageProps> = {}) {
  const props: SourcesPageProps = {
    overview: SOURCES_OVERVIEW,
    onRefreshNow: vi.fn(() => Promise.resolve()),
    onCreateMetric: vi.fn(() => Promise.resolve({ kind: 'created' } as const)),
    onRecordManualCount: vi.fn(() =>
      Promise.resolve({ kind: 'recorded' } as const),
    ),
    onChooseLargeNumberStyle: vi.fn(() => Promise.resolve()),
    ...overrides,
  }
  render(<SourcesPage {...props} />)
  return props
}

test('Fonti lists the metrics and the settings under one heading', () => {
  renderPage()

  expect(
    screen.getByRole('heading', { level: 1, name: 'Fonti dei numeri' }),
  ).toBeDefined()
  expect(screen.getByText('download/anno SDK e-receipts')).toBeDefined()
  expect(screen.getByRole('heading', { name: 'Oltre diecimila' })).toBeDefined()
})

test('"Aggiorna ora" reads the sources and says so when it fails', async () => {
  const onRefreshNow = vi.fn(() => Promise.reject(new Error('offline')))
  renderPage({ onRefreshNow })

  fireEvent.click(screen.getByRole('button', { name: 'Aggiorna ora' }))

  expect(
    await screen.findByText('Aggiornamento non riuscito. Riprova.'),
  ).toBeDefined()
  expect(onRefreshNow).toHaveBeenCalledTimes(1)
})

test('a recorded manual count closes its panel', async () => {
  const props = renderPage()

  fireEvent.click(screen.getByRole('button', { name: /file di test in LECO/ }))
  const value = await screen.findByRole('spinbutton', {
    name: /Valore contato/,
  })
  fireEvent.change(value, { target: { value: '760' } })
  fireEvent.blur(value)
  fireEvent.click(screen.getByRole('button', { name: 'Registra conteggio' }))

  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })
  expect(props.onRecordManualCount).toHaveBeenCalledWith(
    expect.objectContaining({ key: 'leco-test-files', value: 760 }),
  )
})

test('"Nuova fonte" opens the source form', async () => {
  renderPage()

  fireEvent.click(screen.getByRole('button', { name: 'Nuova fonte' }))

  expect(await screen.findByRole('textbox', { name: /Chiave/ })).toBeDefined()
})

test('a source that reads itself shows its text code and copies it', async () => {
  const writeText = vi.fn(() => Promise.resolve())
  vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(writeText)
  renderPage()

  // happy-dom puts a space where the name may break; a browser does not.
  fireEvent.click(
    screen.getByRole('button', { name: /download\/ ?anno SDK e-receipts/ }),
  )
  expect(screen.getByText('{{m:sdk-downloads}}')).toBeDefined()
  fireEvent.click(
    screen.getByRole('button', { name: 'Copia il codice per i testi' }),
  )

  expect(await screen.findByText('Codice copiato.')).toBeDefined()
  expect(writeText).toHaveBeenCalledWith('{{m:sdk-downloads}}')
})
