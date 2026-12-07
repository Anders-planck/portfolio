import { expect, test } from 'vitest'

import { HEAVY_IMAGE_BYTES, imageWeightRule } from './imageweightrule'
import { toContextWithFigure, toNoteWithFigure } from './mediachecks.fixture'

test('an image up to the limit passes', () => {
  expect(
    imageWeightRule(
      toNoteWithFigure(['it']),
      toContextWithFigure({ bytes: HEAVY_IMAGE_BYTES }),
    ),
  ).toEqual([])
})

test('a heavier image warns where it is shown', () => {
  expect(
    imageWeightRule(
      toNoteWithFigure(['it']),
      toContextWithFigure({ bytes: 450_000 }),
    ),
  ).toEqual([
    {
      rule: 'image-weight',
      severity: 'warn',
      field: 'body',
      locale: 'it',
      message: 'This image weighs over 300000 bytes',
    },
  ])
})

test('a heavy PDF is a file, not an image to warn about', () => {
  expect(
    imageWeightRule(
      toNoteWithFigure(['it']),
      toContextWithFigure({ kind: 'file', bytes: 450_000 }),
    ),
  ).toEqual([])
})

test('a finding never repeats the file name, which may hold a reserved term', () => {
  const findings = imageWeightRule(
    toNoteWithFigure(['it']),
    toContextWithFigure({ bytes: 450_000, fileName: 'quuxbrand-chat.png' }),
  )

  expect(JSON.stringify(findings).toLowerCase()).not.toContain('quux')
})
