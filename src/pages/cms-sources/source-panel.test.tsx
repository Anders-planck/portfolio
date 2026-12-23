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
