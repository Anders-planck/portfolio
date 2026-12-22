// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { DEFAULT_MOTION_KNOBS } from '../../features/motion/motion-knobs'
import { MotionSettingsContext } from '../../features/motion/motion-provider'
import { ChapterSection } from './chapter-section'
import {
  ANIMATED_FINE_POINTER,
  renderForReader,
  TEST_CHAPTERS,
} from './stage.fixture'

afterEach(cleanup)

const [OPENING, MIDDLE] = TEST_CHAPTERS

test('the opening is an h1 section with its anchor and the eyebrow 00', async () => {
  if (OPENING === undefined) {
    throw new Error('the fixture has an opening chapter')
  }
  renderForReader(
    <ChapterSection
      chapter={OPENING}
      chapterIndex={0}
      lengthInViewports={1}
      isActive
    />,
    ANIMATED_FINE_POINTER,
  )
  const section = await screen.findByRole('region', {
    name: 'Titolo di apertura',
  })
  expect(section.id).toBe('inizio')
  expect(screen.getByRole('heading', { level: 1 })).toBeDefined()
  expect(screen.getByText('00 / Inizio')).toBeDefined()
  expect(screen.getByText('Testo di Inizio')).toBeDefined()
  expect(section.getAttribute('data-active')).toBe('true')
})

test('a longer chapter is an h2 with a spacer for the rest of its range', async () => {
  if (MIDDLE === undefined) {
    throw new Error('the fixture has a middle chapter')
  }
  renderForReader(
    <ChapterSection
      chapter={MIDDLE}
      chapterIndex={1}
      lengthInViewports={1.5}
      isActive={false}
    />,
    ANIMATED_FINE_POINTER,
  )
  const section = await screen.findByRole('region', { name: 'Titolo di mezzo' })
  expect(screen.getByRole('heading', { level: 2 })).toBeDefined()
  expect(screen.getByText('01 / Mezzo')).toBeDefined()
  const spacer = section.lastElementChild
  expect(spacer?.getAttribute('aria-hidden')).toBe('true')
  expect(spacer?.querySelector('*')).toBeNull()
})

test('with the rising titles off in the CMS the heading lines are simply there', async () => {
  if (OPENING === undefined) {
    throw new Error('the fixture has an opening chapter')
  }
  renderForReader(
    <MotionSettingsContext
      value={{
        mode: 'animated',
        pointer: 'fine',
        knobs: { ...DEFAULT_MOTION_KNOBS, isTitleLinesOn: false },
      }}
    >
      <ChapterSection
        chapter={OPENING}
        chapterIndex={0}
        lengthInViewports={1}
        isActive
      />
    </MotionSettingsContext>,
    ANIMATED_FINE_POINTER,
  )
  const heading = await screen.findByRole('heading', { level: 1 })
  expect(heading.innerHTML).not.toContain('animate-rise')
})
