// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { HistoryPage, type VersionedDocument } from './history-page'
import { VersionsList } from './versions-list'

afterEach(cleanup)

const AT = Date.UTC(2026, 11, 2, 9, 0)
const PROFILE: VersionedDocument = {
  collection: 'profile',
  key: 'main',
  title: 'Anders',
  versionCount: 2,
  lastVersionAt: AT,
}

test('nothing published yet says history appears after the first publish', () => {
  render(
    <HistoryPage
      documents={[]}
      isTruncated={false}
      selected={null}
      onSelect={vi.fn()}
      versions={null}
    />,
  )

  expect(
    screen.getByText(
      'Ancora nessuna versione: compare dopo la prima pubblicazione.',
    ),
  ).toBeDefined()
})

test('choosing a document hands it to the page', () => {
  const onSelect = vi.fn()
  render(
    <HistoryPage
      documents={[PROFILE]}
      isTruncated={false}
      selected={null}
      onSelect={onSelect}
      versions={null}
    />,
  )

  fireEvent.click(screen.getByRole('button', { name: 'Profilo · Anders' }))

  expect(onSelect).toHaveBeenCalledWith(PROFILE)
  expect(screen.getByText('Scegli un documento')).toBeDefined()
})

test('the versions of a document name the live one and the note of each', () => {
  const onSelect = vi.fn()
  const version = {
    versionId: 'v1' as Id<'versions'>,
    createdAt: AT,
    note: 'Prima volta',
    isLive: true,
    changeCount: 4,
  }
  render(
    <VersionsList
      name="Profilo · Anders"
      versions={[version]}
      hasMore={false}
      onLoadMore={vi.fn()}
      selectedId={null}
      onSelect={onSelect}
      detail={null}
    />,
  )

  expect(screen.getByText('Prima volta')).toBeDefined()
  expect(screen.getByText('online ora')).toBeDefined()
  expect(screen.getByText('4 campi cambiati')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: /Versione del/ }))
  expect(onSelect).toHaveBeenCalledWith(version)
})

test('older versions are asked for with a button, shown only when there are more', () => {
  const onLoadMore = vi.fn()
  const props = {
    name: 'Profilo · Anders',
    versions: [],
    selectedId: null,
    onSelect: vi.fn(),
    detail: null,
    onLoadMore,
  }
  const { rerender } = render(<VersionsList {...props} hasMore={false} />)
  expect(screen.queryByRole('button', { name: /più vecchie/ })).toBeNull()

  rerender(<VersionsList {...props} hasMore />)
  fireEvent.click(screen.getByRole('button', { name: /più vecchie/ }))

  expect(onLoadMore).toHaveBeenCalledOnce()
})
