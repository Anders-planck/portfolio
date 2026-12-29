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
  title = PANEL.title,
) {
  const onRestore = vi.fn(() => Promise.resolve())
  render(
    <VersionDetail
      {...PANEL}
      title={title}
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

function openRestore(detail: VersionDetailData, title: string) {
  renderDetail(detail, 'none', title)
  fireEvent.click(screen.getByRole('button', { name: 'Ripristina in bozza' }))
  return screen.getByRole('dialog').textContent
}

test('restoring an empty note says the draft empties and how the note leaves the site', () => {
  const text = openRestore(
    { ...FOUND, collection: 'note', droppedLocales: ['it', 'en'] },
    'Prova',
  )
  expect(text).toContain(
    'Questa versione è vuota: è di prima della prima pubblicazione. Se la ripristini, la bozza di Prova si svuota, e non puoi pubblicarla finché non la riscrivi. Il sito non cambia finché non pubblichi. Per togliere Prova dal sito, eliminala dalla sua lista e pubblica: resta nel Cestino.',
  )
  expect(text).not.toContain('traduzione')
})

test('restoring an empty project says «eliminalo»', () => {
  const text = openRestore(
    { ...FOUND, collection: 'project', droppedLocales: ['it'] },
    'Comanda',
  )
  expect(text).toContain(
    'Per togliere Comanda dal sito, eliminalo dalla sua lista e pubblica: resta nel Cestino.',
  )
})

test('restoring an empty profile, which cannot be deleted, leaves out how to remove it', () => {
  const text = openRestore({ ...FOUND, droppedLocales: ['it'] }, 'Anders')
  expect(text).toContain(
    'non puoi pubblicarla finché non la riscrivi. Il sito non cambia finché non pubblichi.',
  )
  expect(text).not.toContain('Cestino')
})

test('restoring the site settings’ first version says they go back to their initial values', () => {
  const text = openRestore(
    { ...FOUND, collection: 'siteSettings', droppedLocales: ['it'] },
    'Navigazione e SEO',
  )
  expect(text).toContain(
    'Questa versione è di prima della prima pubblicazione. Se la ripristini, la bozza di Navigazione e SEO torna ai valori iniziali e perde i testi che hai scritto. Il sito non cambia finché non pubblichi.',
  )
  expect(text).not.toContain('vuota')
})

test('a version that only lacks one translation keeps today’s sentence', () => {
  const text = openRestore(
    { ...FOUND, collection: 'note', droppedLocales: ['en'] },
    'Prova',
  )
  // The hour is left out: it is the machine's time zone, not the sentence.
  expect(text).toContain('La bozza di Prova torna alla versione del 2 dic 2026')
  expect(text).toContain(
    'Perdi le modifiche non pubblicate, compresa la bozza in inglese. Il sito non cambia finché non pubblichi. La versione non ha la traduzione in inglese: viene eliminata.',
  )
  expect(text).not.toContain('vuota')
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
