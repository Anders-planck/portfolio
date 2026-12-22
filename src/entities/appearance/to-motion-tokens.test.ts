import { expect, test } from 'vitest'

import { createAppearance } from './appearance.fixture'
import { toMotionTokens } from './to-motion-tokens'

const MOTION = createAppearance().motion

test('lists the duration and easing tokens the site would use', () => {
  const rows = toMotionTokens(MOTION)

  expect(rows.map((row) => row.token)).toEqual([
    '--duration-fast',
    '--duration-medium',
    '--duration-medium-max',
    '--duration-slow',
    '--ease-entrance / --ease-move',
  ])
})

test('a slower tempo lengthens every duration', () => {
  const normal = toMotionTokens({ ...MOTION, tempo: 1 })
  const slower = toMotionTokens({ ...MOTION, tempo: 1.5 })
  const fast = (rows: typeof normal) => Number.parseFloat(rows[0]?.value ?? '0')

  expect(fast(slower)).toBe(Math.round(fast(normal) * 1.5))
})

test('the easing follows the character', () => {
  const crisp = toMotionTokens({ ...MOTION, character: 'crisp' })
  const expressive = toMotionTokens({ ...MOTION, character: 'expressive' })

  expect(crisp.at(-1)?.value).not.toBe(expressive.at(-1)?.value)
})

test('page titles take the mockups’ slow duration, scaled by the tempo', () => {
  const slowAt = (tempo: number) =>
    toMotionTokens({ ...MOTION, tempo }).find(
      (row) => row.token === '--duration-slow',
    )?.value

  expect(slowAt(1)).toBe('975ms')
  expect(slowAt(2)).toBe('1950ms')
})
