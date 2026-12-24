// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { MotionDurations } from './motion-durations'

afterEach(cleanup)

const MOTION = createAppearance().motion

test('lists each motion token with where the site uses it', () => {
  render(<MotionDurations motion={MOTION} />)

  expect(screen.getByText('--duration-fast')).toBeDefined()
  expect(screen.getByText('Cursore, passaggio del mouse')).toBeDefined()
  expect(screen.getByText('175 ms')).toBeDefined()
  expect(screen.getByText('--ease-entrance / --ease-move')).toBeDefined()
})

test('the durations follow the tempo', () => {
  render(<MotionDurations motion={{ ...MOTION, tempo: 1.5 }} />)

  expect(screen.getByText('263 ms')).toBeDefined()
})

test('the curve sits in the figures’ place, across the bar and the figure', () => {
  render(<MotionDurations motion={MOTION} />)

  const curve = screen.getByText(/^cubic-bezier\(/)
  const token = screen.getByText('--ease-entrance / --ease-move')
  // Its own cell right beside the token's, with no bar between them, not a
  // third line under the token.
  expect(curve.previousElementSibling?.contains(token)).toBe(true)
  expect(curve.nextElementSibling).toBeNull()
})
