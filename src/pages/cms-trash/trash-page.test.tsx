// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { type TrashEntry, TrashPage, type TrashNotice } from './trash-page'

afterEach(cleanup)

const ENTRY: TrashEntry = {
  trashId: 't1' as Id<'trash'>,
  collection: 'project',
  key: 'sdk',
  title: 'SDK',
  deletedAt: Date.UTC(2026, 11, 2, 9, 0),
}

function renderPage(notice: TrashNotice = { kind: 'none' }, entries = [ENTRY]) {
  const onRestore = vi.fn(() => Promise.resolve())
  render(<TrashPage entries={entries} notice={notice} onRestore={onRestore} />)
  return { onRestore }
}

test('an empty trash says so', () => {
  renderPage({ kind: 'none' }, [])

  expect(screen.getByText('Il cestino è vuoto.')).toBeDefined()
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
