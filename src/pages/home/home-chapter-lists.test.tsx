// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_HOME } from '../../entities/home/home.fixture'
import type { HomeSection } from '../../entities/home/home-query-options'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { FaceCards, PointList, SlabGrid, Timeline } from './home-chapter-lists'

afterEach(cleanup)

function sectionOf<Kind extends HomeSection['kind']>(kind: Kind) {
  const chapter = READY_HOME.chapters.find(
    (entry) => entry.section.kind === kind,
  )
  if (chapter === undefined) {
    throw new Error(`No ${kind} chapter in the fixture`)
  }
  return chapter.section as Extract<HomeSection, { kind: Kind }>
}

test('each face is a card that links in the reader’s locale', async () => {
  renderAtPath(<FaceCards section={sectionOf('faces')} locale="en" />, '/')

  const card = await screen.findByRole('link', { name: /Backend/ })
  // The fixture's faces name no project key: the card opens the gallery.
  expect(card.getAttribute('href')).toBe('/en/lavori')
  expect(card.textContent).toContain('→ SDK e-receipts')
})

test('the slabs link to their projects in the reader’s locale', async () => {
  renderAtPath(<SlabGrid section={sectionOf('projects')} locale="en" />, '/')

  const slab = await screen.findByRole('link', { name: /SDK e-receipts/ })
  expect(slab.getAttribute('href')).toBe('/en/lavori/sdk')
})

test('points are numbered and the timeline writes each period', async () => {
  renderAtPath(
    <>
      <PointList section={sectionOf('page')} />
      <Timeline section={sectionOf('milestones')} locale="it" />
    </>,
    '/',
  )

  expect(await screen.findByText('Errori di architettura')).toBeDefined()
  expect(screen.getByText('01')).toBeDefined()
  expect(screen.getByText('mar 2026 — oggi')).toBeDefined()
})
