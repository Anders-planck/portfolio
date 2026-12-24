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
  const onDeleteForever = vi.fn(() =>
    Promise.resolve({ kind: 'deleted' as const }),
  )
  const onDeleteMediaForever = vi.fn(() =>
    Promise.resolve({ kind: 'deleted' as const }),
  )
  render(
    <TrashPage
      entries={entries}
      media={media}
      notice={notice}
      onRestore={onRestore}
      onRestoreMedia={onRestoreMedia}
      onDeleteForever={onDeleteForever}
      onDeleteMediaForever={onDeleteMediaForever}
    />,
  )
  return { onRestore, onRestoreMedia, onDeleteForever, onDeleteMediaForever }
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
  renderPage({ kind: 'answered', outcome: { kind: 'key-taken' } })

  expect(
    screen.getByText(
      'Esiste già un documento con lo stesso indirizzo: eliminalo o cambia il suo prima.',
    ),
  ).toBeDefined()
})

test('a restore that worked says the draft is back, not online', () => {
  renderPage({ kind: 'answered', outcome: { kind: 'restored' } })

  expect(screen.getByText('Ripristinato in bozza.')).toBeDefined()
})

test('deleting for good asks first, and says it cannot be undone', async () => {
  const { onDeleteForever } = renderPage()

  fireEvent.click(
    screen.getByRole('button', { name: 'Elimina per sempre SDK' }),
  )
  const dialog = await screen.findByRole('dialog', {
    name: 'Eliminare per sempre SDK?',
  })
  expect(dialog.textContent).toContain(
    'Non si può annullare: sparisce anche dal Cestino, con tutte le sue lingue.',
  )
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Elimina per sempre' }),
  )

  await waitFor(() => {
    expect(onDeleteForever).toHaveBeenCalledWith(ENTRY)
  })
})

test('a media is deleted for good from its own row', async () => {
  const { onDeleteMediaForever } = renderPage({ kind: 'none' }, [], [MEDIA])

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Elimina per sempre og-review-agenti.png',
    }),
  )
  fireEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', {
      name: 'Elimina per sempre',
    }),
  )

  await waitFor(() => {
    expect(onDeleteMediaForever).toHaveBeenCalledWith(MEDIA)
  })
})

test('a note whose address another note took names it, and stays', () => {
  renderPage({
    kind: 'answered',
    outcome: { kind: 'slug-taken', slug: 'review-agenti' },
  })

  expect(screen.getByRole('alert').textContent).toBe(
    '/note/review-agenti è già di un’altra nota: cambia lì l’indirizzo, poi ripristina questa.',
  )
})

test('a restored media says it is back in Media', () => {
  renderPage({ kind: 'answered', outcome: { kind: 'media-restored' } })

  expect(screen.getByText('Ripristinato in Media.')).toBeDefined()
})
