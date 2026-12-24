// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import {
  type DeletedMedia,
  type TrashEntry,
  type TrashNotice,
  TrashPage,
} from './trash-page'

afterEach(cleanup)

const ENTRY: TrashEntry = {
  trashId: 't1' as Id<'trash'>,
  collection: 'project',
  key: 'sdk',
  title: 'SDK',
  deletedAt: Date.UTC(2026, 11, 2, 9, 0),
}

const MEDIA: DeletedMedia = {
  mediaId: 'm1' as Id<'media'>,
  fileName: 'og-review-agenti.png',
  deletedAt: Date.UTC(2026, 11, 3, 9, 0),
}

function renderPage(
  notice: TrashNotice = { kind: 'none' },
  entries = [ENTRY],
  media: DeletedMedia[] = [],
) {
  const onRestore = vi.fn(() => Promise.resolve())
  const onRestoreMedia = vi.fn(() => Promise.resolve())
  render(
    <TrashPage
      entries={entries}
      media={media}
      notice={notice}
      onRestore={onRestore}
      onRestoreMedia={onRestoreMedia}
    />,
  )
  return { onRestore, onRestoreMedia }
}

test('a deleted media is listed with the drafts, latest first, and can be restored', () => {
  const { onRestoreMedia } = renderPage({ kind: 'none' }, [ENTRY], [MEDIA])

  const rows = screen.getAllByRole('listitem')
  expect(rows[0]?.textContent).toContain('og-review-agenti.png')
  expect(rows[0]?.textContent).toContain('Media · eliminato il')
  fireEvent.click(
    screen.getByRole('button', { name: 'Ripristina og-review-agenti.png' }),
  )

  expect(onRestoreMedia).toHaveBeenCalledWith(MEDIA)
})

test('an empty trash says so', () => {
  renderPage({ kind: 'none' }, [])

  expect(screen.getByText('Il cestino è vuoto')).toBeDefined()
})

test('a deleted draft can be restored', () => {
  const { onRestore } = renderPage()

  fireEvent.click(screen.getByRole('button', { name: 'Ripristina SDK' }))

  expect(onRestore).toHaveBeenCalledWith(ENTRY)
})

test('each outcome of a restore is said in words', () => {
  renderPage({ kind: 'answered', outcome: 'key-taken' })

  expect(
    screen.getByText(
      'Esiste già un documento con lo stesso indirizzo: eliminalo o cambia il suo prima.',
    ),
  ).toBeDefined()
})

test('a restore that worked says the draft is back, not online', () => {
  renderPage({ kind: 'answered', outcome: 'restored' })

  expect(screen.getByText('Ripristinato in bozza.')).toBeDefined()
})
