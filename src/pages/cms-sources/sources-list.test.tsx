// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SOURCES_OVERVIEW } from './sources.fixture'
import { SourcesList } from './sources-list'

afterEach(cleanup)

function renderList(onOpen = vi.fn()) {
  render(
    <SourcesList
      rows={SOURCES_OVERVIEW.metrics}
      selectedKey={null}
      onOpen={onOpen}
    />,
  )
  return onOpen
}

function findRow(text: string) {
  const row = screen.getByText(text).closest('li')
  if (row === null) {
    throw new Error(`No row holds "${text}"`)
  }
  return within(row)
}

test('each metric shows its figure, source, refresh and status', () => {
  renderList()

  const row = findRow('download/anno SDK e-receipts')
  expect(row.getByText('8.489')).toBeDefined()
  expect(row.getByText('npm API')).toBeDefined()
  expect(row.getByText('@a-cube-io/ereceipts-js-sdk')).toBeDefined()
  expect(row.getByText('Ogni giorno')).toBeDefined()
})

test('a metric without a verified reading shows no figure, never zero', () => {
  renderList()

  const row = findRow('commit miei in expo-mutual-tls')
  expect(row.getByText('nessun valore')).toBeDefined()
  expect(row.queryByText('0')).toBeNull()
})

test('a manual row shows its evidence and day, and opens its source', () => {
  const onOpen = renderList()

  const row = findRow('file di test in LECO')
  expect(row.getByText('Conteggio a mano del 23 nov 2026')).toBeDefined()
  fireEvent.click(row.getByRole('button'))

  expect(onOpen).toHaveBeenCalledWith('leco-test-files')
})

test('with no metrics the list says how to add one', () => {
  render(<SourcesList rows={[]} selectedKey={null} onOpen={vi.fn()} />)

  expect(screen.getByText('Aggiungine una con «Nuova fonte».')).toBeDefined()
})
