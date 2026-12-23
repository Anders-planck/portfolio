// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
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
      panel={null}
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
      panel={null}
    />,
  )

  expect(screen.getByText('Profilo · 2 versioni')).toBeDefined()
  fireEvent.click(screen.getByText('Anders'))

  expect(onSelect).toHaveBeenCalledWith(PROFILE)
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
    />,
  )

  expect(screen.getByText('Prima volta · 4 campi')).toBeDefined()
  expect(screen.getByText('Online ora')).toBeDefined()
  fireEvent.click(screen.getByText(formatCmsDateTime(AT)))
  expect(onSelect).toHaveBeenCalledWith(version)
})

test('older versions are asked for with a button, shown only when there are more', () => {
  const onLoadMore = vi.fn()
  const props = {
    name: 'Profilo · Anders',
    versions: [
      {
        versionId: 'v1' as Id<'versions'>,
        createdAt: AT,
        note: null,
        isLive: false,
        changeCount: 1,
      },
    ],
    selectedId: null,
    onSelect: vi.fn(),
    onLoadMore,
  }
  const { rerender } = render(<VersionsList {...props} hasMore={false} />)
  expect(screen.queryByRole('button', { name: /più vecchie/ })).toBeNull()

  rerender(<VersionsList {...props} hasMore />)
  fireEvent.click(screen.getByRole('button', { name: /più vecchie/ }))

  expect(onLoadMore).toHaveBeenCalledOnce()
})
