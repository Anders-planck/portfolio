// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  type RestoreNotice,
  VersionDetail,
  type VersionDetailData,
} from './version-detail'

afterEach(cleanup)

const AT = Date.UTC(2026, 11, 2, 9, 0)

const FOUND: VersionDetailData = {
  kind: 'found',
  collection: 'profile',
  key: 'main',
  changesFromPrevious: [
    { field: 'subtitle', locale: 'it', before: 'Uno', after: 'Due' },
  ],
  changesToDraft: [
    { field: 'subtitle', locale: 'it', before: 'Tre', after: 'Due' },
  ],
  droppedLocales: [],
}

const PANEL = {
  itemKey: 'profile/main',
  title: 'Anders',
  description: 'Profilo · 2 versioni',
  onClose: () => undefined,
  versions: null,
}

function renderDetail(
  detail: VersionDetailData | 'failed' | null,
  notice: RestoreNotice = 'none',
) {
  const onRestore = vi.fn(() => Promise.resolve())
  render(
    <VersionDetail
      {...PANEL}
      createdAt={AT}
      detail={detail}
      notice={notice}
      onRestore={onRestore}
    />,
  )
  return { onRestore }
}

test('it shows what the version changed and what restoring would change', () => {
  renderDetail(FOUND)

  expect(
    screen.getByText('Cosa cambiava rispetto alla versione prima'),
  ).toBeDefined()
  expect(
    screen.getByText('Cosa cambia in bozza se la ripristini'),
  ).toBeDefined()
  expect(screen.getByText('Tre')).toBeDefined()
})

test('the restore dialog names the locales it deletes, and says nothing when none', () => {
  const { unmount } = render(
    <VersionDetail
      {...PANEL}
      createdAt={AT}
      detail={{ ...FOUND, droppedLocales: ['en', 'fr'] }}
      notice="none"
      onRestore={vi.fn(() => Promise.resolve())}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Ripristina in bozza' }))
  expect(
    screen.getByText(
      /comprese le bozze in inglese e francese\..*La versione non ha le traduzioni in inglese e francese: vengono eliminate\./,
    ),
  ).toBeDefined()
  unmount()

  renderDetail(FOUND)
  fireEvent.click(screen.getByRole('button', { name: 'Ripristina in bozza' }))
  expect(screen.queryByText(/eliminat|compres/)).toBeNull()
})

test('a detail that cannot be read says so, without waiting on', () => {
  renderDetail('failed')

  expect(screen.getByRole('alert').textContent).toContain(
    'Non riesco a leggere i dati',
  )
  expect(screen.queryByText('Caricamento…')).toBeNull()
})

test('restoring asks first and then restores', () => {
  const { onRestore } = renderDetail(FOUND)

  fireEvent.click(screen.getByRole('button', { name: 'Ripristina in bozza' }))
  expect(onRestore).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Ripristina' }))

  expect(onRestore).toHaveBeenCalledTimes(1)
})

test('a restored version points to Pubblica', () => {
  renderDetail(FOUND, 'restored')

  expect(
    screen.getByRole('link', { name: 'Vai a Pubblica' }).getAttribute('href'),
  ).toBe('/cms/pubblica')
})

test('a version that is gone says so, and one still loading waits', () => {
  renderDetail({ kind: 'not-found' })
  expect(screen.getByText('Questa versione non esiste.')).toBeDefined()

  cleanup()
  renderDetail(null)
  expect(screen.getByText('Caricamento…')).toBeDefined()
})
