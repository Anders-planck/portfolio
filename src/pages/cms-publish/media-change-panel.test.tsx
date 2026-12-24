// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { MediaChangePanel } from './media-change-panel'

afterEach(cleanup)

const PICTURE = {
  src: 'https://media.example/a.png',
  srcSet: null,
}

test('the file before and after, each with its picture', () => {
  render(
    <MediaChangePanel
      media={{
        mediaId: 'media-1' as Id<'media'>,
        fileName: 'pannello-comanda.png',
        objectKey: 'media/2/pannello-comanda.png',
        from: {
          bytes: 301_000,
          widthPx: 1440,
          heightPx: 900,
          preview: PICTURE,
        },
        to: { bytes: 318_000, widthPx: 1440, heightPx: 900, preview: PICTURE },
        usages: [],
      }}
      onClose={vi.fn()}
    />,
  )

  expect(screen.getByRole('img', { name: 'Prima: anteprima' })).toBeDefined()
  expect(screen.getByRole('img', { name: 'Dopo: anteprima' })).toBeDefined()
  expect(screen.getByText('318 KB · 1440 × 900')).toBeDefined()
  // Not shown anywhere yet: the note names no place.
  expect(
    screen.getByText(
      'Alt, usi e codice restano gli stessi. Dopo la pubblicazione il sito mostra il file nuovo.',
    ),
  ).toBeDefined()
})

test('a file with no picture (a PDF) shows no image to a screen reader', () => {
  render(
    <MediaChangePanel
      media={{
        mediaId: 'media-2' as Id<'media'>,
        fileName: 'cv.pdf',
        objectKey: 'media/3/cv.pdf',
        from: { bytes: 90_000, widthPx: null, heightPx: null, preview: null },
        to: { bytes: 95_000, widthPx: null, heightPx: null, preview: null },
        usages: [],
      }}
      onClose={vi.fn()}
    />,
  )

  expect(screen.queryByRole('img')).toBeNull()
  expect(screen.getByText('95 KB')).toBeDefined()
})
