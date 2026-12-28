// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_HOME } from '../../entities/home/home.fixture'
import type { HomeChapter } from '../../entities/home/home-query-options'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { HomeChapterContent } from './home-chapter-content'

afterEach(cleanup)

function findChapter(key: string): HomeChapter {
  const chapter = READY_HOME.chapters.find((entry) => entry.key === key)
  if (chapter === undefined) {
    throw new Error(`No chapter ${key} in the fixture`)
  }
  return chapter
}

function renderChapter(key: string) {
  return renderAtPath(
    <HomeChapterContent chapter={findChapter(key)} locale="it" />,
    '/',
  )
}

test('the hero shows the Profile subtitle and its calls to action', async () => {
  renderChapter('hero')

  expect(
    await screen.findByText('Frontend e full-stack in TypeScript.'),
  ).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'Tutti i lavori' }).getAttribute('href'),
  ).toBe('/lavori')
})

test('the disciplines show each face once, as a linked card with its project', async () => {
  renderChapter('discipline')

  // One list for the whole linear layout, phones and from 1024px alike.
  expect(await screen.findAllByText('Backend')).toHaveLength(1)
  const card = screen.getByRole('link', { name: /Backend/ })
  expect(card.getAttribute('href')).toBe('/lavori')
  expect(card.textContent).toContain('→ SDK e-receipts')
})

test('the gallery shows slabs that link to their projects, figures rendered', async () => {
  renderChapter('lavori')

  const slab = await screen.findByRole('link', { name: /SDK e-receipts/ })
  expect(slab.getAttribute('href')).toBe('/lavori/sdk')
  expect(slab.textContent).toContain('8.489 download')
})

test('the page source lists its points', async () => {
  renderChapter('ai')

  expect(await screen.findByText('Errori di architettura')).toBeDefined()
})

test('the timeline writes each period, and an unavailable figure as such', async () => {
  renderChapter('percorso')

  expect(await screen.findByText('mar 2026 — oggi')).toBeDefined()
  expect(screen.getByText('n/d Software Engineer')).toBeDefined()
})

test('the contacts link the Profile email and links', async () => {
  renderChapter('contatti')

  expect(
    (await screen.findByRole('link', { name: 'Scrivimi' })).getAttribute(
      'href',
    ),
  ).toBe('mailto:anders@example.com')
  expect(
    screen.getByRole('link', { name: 'GitHub' }).getAttribute('href'),
  ).toBe('https://github.com/Anders-planck')
})
