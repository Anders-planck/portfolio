import { expect, test } from 'vitest'

import {
  type BlockArrangement,
  FRONT_BLOCK_POSE,
} from '../../features/block/block-pose'
import { DEFAULT_BLOCK_SETTINGS } from '../../features/block/block-settings'
import {
  RESTING_MOTION,
  type SceneFrame,
  toChapterSceneFrame,
} from '../../features/block/to-scene-frame'
import {
  CHAPTER_EASED_PROPERTY,
  CHAPTER_SHARE_PROPERTY,
  toChapterShareDeclarations,
  toCssFollowingShare,
} from './to-css-following-share'

test('a value that stays through the chapter stays as it is', () => {
  expect(toCssFollowingShare(['scale(0.5)', 'scale(0.5)', 'scale(0.5)'])).toBe(
    'scale(0.5)',
  )
})

test('a number moving with the share follows the share, in its unit', () => {
  expect(
    toCssFollowingShare([
      'rotateX(-14deg)',
      'rotateX(-19deg)',
      'rotateX(-24deg)',
    ]),
  ).toBe(`rotateX(calc(-14deg + -10deg * var(${CHAPTER_SHARE_PROPERTY})))`)
})

test('a number moving with the eased share follows the eased share', () => {
  expect(toCssFollowingShare(['scale(1)', 'scale(0.825)', 'scale(0.8)'])).toBe(
    `scale(calc(1 + -0.19999999999999996 * var(${CHAPTER_EASED_PROPERTY})))`,
  )
})

test('a frame whose functions change within the chapter is refused', () => {
  expect(() =>
    toCssFollowingShare(['scale(1)', 'scale(1) rotate(1deg)', 'scale(1)']),
  ).toThrow()
})

test('the share is read on the Stage progress, from the chapter start', () => {
  expect(
    toChapterShareDeclarations({
      scrollRangeStart: 0.25,
      scrollRangeEnd: 0.75,
    }),
  ).toContain(
    `${CHAPTER_SHARE_PROPERTY}:clamp(0, (var(--stage-progress, 0.25) - 0.25) / 0.5, 1)`,
  )
})

/** The CSS at `share`: each `calc()` worked out as the browser would. */
function toValueAtShare(css: string, share: number): string {
  const eased = 1 - (1 - share) ** 3
  return css.replace(
    /calc\((\S+?)([a-z%]*) \+ (\S+?)[a-z%]* \* var\((--[a-z-]+)\)\)/g,
    (...[, start, unit, span, property]: string[]) =>
      `${String(Number(start) + Number(span) * (property === CHAPTER_SHARE_PROPERTY ? share : eased))}${unit ?? ''}`,
  )
}

function readNumbers(value: string): number[] {
  return Array.from(value.matchAll(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g), Number)
}

function toValues(frame: SceneFrame): string[] {
  return [
    frame.stageTransform,
    frame.blockTransform,
    ...[...frame.faces, ...frame.caps].flatMap((part) => [
      part.transform,
      String(part.opacity),
    ]),
  ]
}

for (const arrangement of [
  'block',
  'disassemble',
  'gallery',
  'layers',
] as const satisfies readonly BlockArrangement[]) {
  test(`the ${arrangement} frame's CSS is the drive's frame anywhere in the chapter`, () => {
    const chapters = [
      {
        blockPose: {
          ...FRONT_BLOCK_POSE,
          turnDeg: 90,
          turnEasing: 'out' as const,
          scale: 0.8,
          stageOffset: { xRem: 3, yRem: -2 },
          arrangement,
        },
      },
    ]
    const frameAt = (share: number) =>
      toChapterSceneFrame({
        chapterIndex: 0,
        share,
        chapters,
        settings: DEFAULT_BLOCK_SETTINGS,
        motion: RESTING_MOTION,
      })
    const samples = [frameAt(0), frameAt(0.5), frameAt(1)].map(toValues)
    const css = (samples[0] ?? []).map((_value, valueIndex) =>
      toCssFollowingShare([
        samples[0]?.[valueIndex] ?? '',
        samples[1]?.[valueIndex] ?? '',
        samples[2]?.[valueIndex] ?? '',
      ]),
    )
    for (const share of [0.13, 0.62, 0.97]) {
      const drive = toValues(frameAt(share)).flatMap(readNumbers)
      const shown = css
        .map((value) => toValueAtShare(value, share))
        .flatMap(readNumbers)
      expect(shown).toHaveLength(drive.length)
      shown.forEach((number, numberIndex) => {
        expect(number).toBeCloseTo(drive[numberIndex] ?? Number.NaN, 9)
      })
    }
  })
}
