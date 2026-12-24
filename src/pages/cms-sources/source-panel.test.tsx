// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SourcePanel } from './source-panel'
import { SOURCES_MESSAGES } from './sources-messages'
import type { SourceRow } from './to-source-row-view'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const ROW: SourceRow = {
  key: 'sdk-downloads',
  label: 'SDK e-receipts',
  unit: 'download',
  format: 'count',
  source: { kind: 'npm', packageName: '@a/sdk', cadence: 'daily' },
  display: null,
  verifiedAt: null,
  evidence: null,
  status: { kind: 'awaiting-reading' },
}

test('a source that never answered says so beside what happens', () => {
  render(<SourcePanel row={ROW} onClose={vi.fn()} />)

  expect(screen.getByRole('heading', { name: 'nessun valore' })).toBeDefined()
  expect(screen.getByText('@a/sdk')).toBeDefined()
  expect(screen.getByText('{{m:sdk-downloads}}')).toBeDefined()
})

test('a browser that will not copy says to do it by hand', async () => {
  vi.stubGlobal('navigator', {
    clipboard: { writeText: () => Promise.reject(new Error('denied')) },
  })
  render(<SourcePanel row={ROW} onClose={vi.fn()} />)

  fireEvent.click(
    screen.getByRole('button', { name: 'Copia il codice per i testi' }),
  )

  expect(
    await screen.findByText(SOURCES_MESSAGES.detail.copyFailed),
  ).toBeDefined()
})

test('a source that stopped answering dates the value it keeps', () => {
  const gaveAValue: SourceRow = {
    ...ROW,
    display: '9.987',
    verifiedAt: Date.UTC(2026, 10, 25, 4),
    status: { kind: 'ok' },
  }
  const { rerender } = render(
    <SourcePanel row={gaveAValue} onClose={vi.fn()} />,
  )
  expect(screen.queryByText('Ultimo valore')).toBeNull()

  rerender(
    <SourcePanel
      row={{
        ...gaveAValue,
        status: {
          kind: 'failing',
          failedAt: Date.UTC(2026, 11, 23, 8),
          reason: { kind: 'http', status: 503 },
        },
      }}
      onClose={vi.fn()}
    />,
  )

  const term = screen.getByText('Ultimo valore')
  expect(term.parentElement?.parentElement?.textContent).toContain(
    '25 nov 2026',
  )
})

test('a source that never gave a value has no date for one', () => {
  render(
    <SourcePanel
      row={{
        ...ROW,
        status: {
          kind: 'failing',
          failedAt: Date.UTC(2026, 11, 23, 8),
          reason: { kind: 'http', status: 503 },
        },
      }}
      onClose={vi.fn()}
    />,
  )

  expect(screen.queryByText('Ultimo valore')).toBeNull()
})

test('a figure is titled with what it counts', () => {
  render(
    <SourcePanel
      row={{ ...ROW, display: '9.987', verifiedAt: 0, status: { kind: 'ok' } }}
      onClose={vi.fn()}
    />,
  )

  expect(screen.getByRole('heading', { name: '9.987 download' })).toBeDefined()
})
