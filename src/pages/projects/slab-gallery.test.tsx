// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { SlabGallery, type SlabGalleryItem } from './slab-gallery'

afterEach(cleanup)

const SLABS: SlabGalleryItem[] = [
  {
    key: 'sdk',
    ordinal: '01',
    href: '/lavori/sdk',
    title: 'SDK e-receipts',
    line: 'TypeScript per Node',
    proof: 'pacchetto npm',
    kindLabel: 'Open source',
    year: '2025',
    colorToken: 'blue',
  },
  {
    key: 'pizzeria',
    ordinal: '02',
    href: '/lavori/pizzeria',
    title: 'Ordini da QR',
    line: 'Ordini al tavolo',
    proof: 'in uso',
    kindLabel: 'Cliente reale',
    year: '2024',
    colorToken: 'orange',
  },
]

function renderGallery(slabs = SLABS) {
  return renderAtPath(
    <SlabGallery
      header={null}
      slabs={slabs}
      label="Lastre dei lavori"
      cursorLabel="Apri"
      toPositionText={(index, total) => `${index} / ${total}`}
    />,
    '/lavori',
  )
}

test('every slab is a focusable link with its description for a screen reader', async () => {
  renderGallery()

  const link = await screen.findByRole('link', { name: /SDK e-receipts/ })
  expect(link.getAttribute('href')).toBe('/lavori/sdk')
  const descriptionId = link.getAttribute('aria-describedby') ?? ''
  expect(document.getElementById(descriptionId)?.textContent).toBe(
    'TypeScript per Node. pacchetto npm',
  )
  expect(screen.getAllByRole('link')).toHaveLength(2)
})

test('the slabs are the items of a list in a section named for the gallery', async () => {
  renderGallery()

  expect(
    await screen.findByRole('region', { name: 'Lastre dei lavori' }),
  ).toBeDefined()
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
})

test('the visible details are hidden from a screen reader, which has the description', async () => {
  renderGallery()

  await screen.findByRole('link', { name: /SDK e-receipts/ })
  const visibleLine = screen.getAllByText('TypeScript per Node')[0]
  expect(visibleLine?.closest('[aria-hidden="true"]')).not.toBeNull()
})

test('focusing a slab does not fail outside the immersive layout', async () => {
  renderGallery()

  const link = await screen.findByRole('link', { name: /Ordini da QR/ })
  fireEvent.focus(link)

  expect(link).toBeDefined()
})

test('only the slab at the middle is marked centred, the rest are not', async () => {
  renderGallery()

  const items = await screen.findAllByRole('listitem')
  expect(items.map((item) => item.getAttribute('data-centred'))).toEqual([
    'true',
    'false',
  ])
})
