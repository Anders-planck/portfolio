// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { MotionTokensTable } from './motion-tokens-table'

afterEach(cleanup)

const MOTION = createAppearance().motion

test('lists each motion token with where the site uses it', () => {
  render(<MotionTokensTable motion={MOTION} />)

  expect(screen.getByText('--duration-fast')).toBeDefined()
  expect(screen.getByText('cursore, hover')).toBeDefined()
  expect(screen.getByText('--ease-entrance / --ease-move')).toBeDefined()
})

test('the value column names the tempo and follows it', () => {
  render(<MotionTokensTable motion={{ ...MOTION, tempo: 1.5 }} />)

  expect(screen.getByText('Valore a tempo 1,5')).toBeDefined()
  expect(screen.getByText('263ms')).toBeDefined()
})
