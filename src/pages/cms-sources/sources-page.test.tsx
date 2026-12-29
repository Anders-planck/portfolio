// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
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

/** The manual row again, under another key: two counts to type. */
const SECOND_MANUAL = SOURCES_OVERVIEW.metrics.flatMap((row) =>
  row.key === 'leco-test-files'
    ? [{ ...row, key: 'leco-fixtures', label: 'fixture in LECO' }]
    : [],
)

async function openCount(name: RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
  return screen.findByRole('spinbutton', { name: /Valore contato/ })
}

function typeCount(value: string, evidence = '') {
  const field = screen.getByRole('spinbutton', { name: /Valore contato/ })
  fireEvent.change(field, { target: { value } })
  fireEvent.blur(field)
  if (evidence !== '') {
    fireEvent.change(screen.getByRole('textbox', { name: /Prova/ }), {
      target: { value: evidence },
    })
  }
}

const cancel = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))
}

/** A count and its proof typed, then «Annulla». */
async function cancelTypedCount() {
  await openCount(/file di test in LECO/)
  typeCount('760', 'find tests | wc -l')
  cancel()
}

/** A count typed in the LECO row, then its panel closed by `close`. */
async function closeTypedCount(close: () => void) {
  await openCount(/file di test in LECO/)
  typeCount('760')
  close()
}

const expectCountKept = async () => {
  expect(await openCount(/file di test in LECO/)).toHaveProperty('value', '760')
}

const closeWithX = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
}

test('«Annulla» on a typed count asks, worded with its proof', async () => {
  renderPage()

  await cancelTypedCount()

  const question = await screen.findByRole('dialog', {
    name: 'Scartare il conteggio?',
  })
  expect(
    within(question).getByText(
      'Hai scritto un conteggio e la sua prova ma non l’hai registrato. Se chiudi, si perde.',
    ),
  ).toBeDefined()
})

test('«Continua a scrivere» goes back to the count as it was', async () => {
  renderPage()
  await cancelTypedCount()

  fireEvent.click(
    await screen.findByRole('button', { name: 'Continua a scrivere' }),
  )

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  expect(
    screen.getByRole('spinbutton', { name: /Valore contato/ }),
  ).toHaveProperty('value', '760')
})

test('«Scarta il conteggio» empties the count and closes, recording nothing', async () => {
  const props = renderPage()
  await cancelTypedCount()

  fireEvent.click(
    await screen.findByRole('button', { name: 'Scarta il conteggio' }),
  )

  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })
  expect(await openCount(/file di test in LECO/)).toHaveProperty('value', '')
  expect(props.onRecordManualCount).not.toHaveBeenCalled()
})

test('a count typed without its proof is worded without it', async () => {
  renderPage()

  await closeTypedCount(cancel)

  expect(
    await screen.findByText(
      'Hai scritto un conteggio ma non l’hai registrato. Se chiudi, si perde.',
    ),
  ).toBeDefined()
})

test('«Annulla» with nothing typed closes at once', async () => {
  renderPage()
  await openCount(/file di test in LECO/)

  cancel()

  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('«Annulla» on another row asks nothing and leaves the first row’s count', async () => {
  renderPage({
    overview: {
      ...SOURCES_OVERVIEW,
      metrics: [...SOURCES_OVERVIEW.metrics, ...SECOND_MANUAL],
    },
  })
  await closeTypedCount(closeWithX)
  await openCount(/fixture in LECO/)

  cancel()

  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })
  expect(screen.queryByRole('dialog')).toBeNull()
  await expectCountKept()
})

async function fillNewSource() {
  fireEvent.click(screen.getByRole('button', { name: 'Nuova fonte' }))
  fireEvent.change(await screen.findByRole('textbox', { name: /Chiave/ }), {
    target: { value: 'nuovo-pacchetto' },
  })
}

test('«Annulla» on a filled new source asks with its own words', async () => {
  renderPage()
  await fillNewSource()

  cancel()

  const question = await screen.findByRole('dialog', {
    name: 'Scartare la fonte?',
  })
  expect(
    within(question).getByText(
      'Hai compilato una fonte ma non l’hai creata. Se chiudi, si perde.',
    ),
  ).toBeDefined()
})

test('«Scarta la fonte» closes, creating nothing', async () => {
  const props = renderPage()
  await fillNewSource()
  cancel()

  fireEvent.click(
    await screen.findByRole('button', { name: 'Scarta la fonte' }),
  )

  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })
  expect(props.onCreateMetric).not.toHaveBeenCalled()
})

test('X closes the count without asking, and keeps it', async () => {
  renderPage()

  await closeTypedCount(closeWithX)

  expect(screen.queryByRole('dialog')).toBeNull()
  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })
  await expectCountKept()
})

test('Escape closes the count without asking, and keeps it', async () => {
  renderPage()

  await closeTypedCount(() => {
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: 'Escape',
    })
  })

  expect(screen.queryByRole('dialog')).toBeNull()
  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })
  await expectCountKept()
})

test('another row replaces the count without asking, and keeps it', async () => {
  renderPage()

  await closeTypedCount(() => {
    fireEvent.click(
      screen.getByRole('button', { name: /download\/ ?anno SDK e-receipts/ }),
    )
  })

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByText('{{m:sdk-downloads}}')).toBeDefined()
  await expectCountKept()
})

test('Escape keeps a number still in its field', async () => {
  renderPage()
  const field = await openCount(/file di test in LECO/)
  field.focus()
  fireEvent.change(field, { target: { value: '760' } })

  fireEvent.keyDown(field, { key: 'Escape' })

  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })
  await expectCountKept()
})

test('«Annulla» on a rejected number asks too', async () => {
  renderPage()
  await openCount(/file di test in LECO/)
  typeCount('12x')

  cancel()

  expect(
    await screen.findByRole('dialog', { name: 'Scartare il conteggio?' }),
  ).toBeDefined()
})
