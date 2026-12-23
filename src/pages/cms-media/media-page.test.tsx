// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  CV_ENTRY,
  MEDIA_LIMITS,
  SCREENSHOT_ENTRY,
} from '../../entities/media/media.fixture'
import type { MediaLibrary } from '../../entities/media/media-library-query-options'
import { MediaPage } from './media-page'

afterEach(cleanup)

const LIBRARY: MediaLibrary = {
  isStorageConfigured: true,
  hasImageVariants: false,
  limits: MEDIA_LIMITS,
  media: [SCREENSHOT_ENTRY],
}

function renderPage(library: MediaLibrary, onSaveAlt = vi.fn()) {
  render(
    <MediaPage
      library={library}
      onCreateUploadUrl={vi.fn()}
      onCompleteUpload={vi.fn()}
      onSaveAlt={onSaveAlt}
    />,
  )
}

function openRow(name: RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

test('without storage the page says so and uploads are off', () => {
  renderPage({ ...LIBRARY, isStorageConfigured: false })

  expect(screen.getByText('Archivio R2 non configurato.')).toBeDefined()
})

test('without transformations the page says images are served as uploaded', () => {
  renderPage(LIBRARY)

  expect(screen.getByText(/Le varianti AVIF\/WebP si attivano/)).toBeDefined()
})

test('the alt editor saves the alt of the image it was opened for', async () => {
  const onSaveAlt = vi.fn(() =>
    Promise.resolve({ kind: 'saved' as const, savedAt: 1 }),
  )
  renderPage(LIBRARY, onSaveAlt)

  openRow(/bussola-chat/)
  const english = await screen.findByRole('textbox', { name: 'Alt · English' })
  fireEvent.change(english, { target: { value: 'Bussola chat' } })
  fireEvent.blur(english)

  expect(await screen.findByText('Salvato')).toBeDefined()
  expect(onSaveAlt).toHaveBeenCalledWith({
    mediaId: SCREENSHOT_ENTRY.mediaId,
    locale: 'en',
    alt: 'Bussola chat',
  })
})

test('each row says where the media is used and how its alt stands', () => {
  renderPage({ ...LIBRARY, media: [SCREENSHOT_ENTRY, CV_ENTRY] })

  expect(screen.getByText('Manca: EN, FR, DE')).toBeDefined()
  expect(screen.getByText('Alt non serve')).toBeDefined()
  expect(screen.getByText(/Non usato/).textContent).toContain(
    '240 KB · 1440 × 900',
  )
  expect(screen.getByText(/Profilo · CV/).textContent).toContain('90 KB')
})

test('a file opens with its uses and its link, without alt or code', () => {
  renderPage({ ...LIBRARY, media: [CV_ENTRY] })

  openRow(/cv-anders-planck/)

  expect(
    screen.getByRole('link', { name: 'Apri il file' }).getAttribute('href'),
  ).toBe(CV_ENTRY.url)
  expect(screen.getByText('CV · pubblicato')).toBeDefined()
  expect(screen.queryByRole('textbox')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Copia il codice' })).toBeNull()
})

test('an image gives the code a note writes to show it, and copies it', async () => {
  const writeText = vi.fn(() => Promise.resolve())
  vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(writeText)
  renderPage(LIBRARY)
  openRow(/bussola-chat/)

  fireEvent.click(screen.getByRole('button', { name: 'Copia il codice' }))

  expect(
    await screen.findByRole('button', { name: 'Codice copiato' }),
  ).toBeDefined()
  // `convex/media.test.ts` publishes a note holding this same code.
  expect(writeText).toHaveBeenCalledWith(
    `::figure[didascalia]{media="${SCREENSHOT_ENTRY.mediaId}"}`,
  )
  vi.restoreAllMocks()
})

test('an empty library says how to start', () => {
  renderPage({ ...LIBRARY, media: [] })

  expect(screen.getByText('Nessun media')).toBeDefined()
  expect(screen.getByText('Carica il primo file.')).toBeDefined()
})
