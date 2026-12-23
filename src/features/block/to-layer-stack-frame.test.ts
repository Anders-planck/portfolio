import { runInNewContext } from 'node:vm'

import { describe, expect, test } from 'vitest'

import { toLayerStackFrame, toOpeningLayerCss } from './to-layer-stack-frame'

const STILL = {
  pointer: undefined,
  turnYawDeg: 0,
  dragPitchDeg: 0,
  hoveredLayerIndex: undefined,
}
const frameAt = (share: number, motion = {}, isOpen = true) =>
  toLayerStackFrame({
    isOpen,
    share,
    layerCount: 4,
    motion: { ...STILL, ...motion },
    isFollowingPointer: true,
  })

describe('the stack of layers', () => {
  test('is closed outside its chapter and as the chapter starts', () => {
    expect(frameAt(0.5, {}, false).layerTransforms[0]).toBe(
      'translateY(-5.75rem) translateZ(0rem)',
    )
    expect(frameAt(0).layerTransforms).toEqual(
      frameAt(0.5, {}, false).layerTransforms,
    )
  })

  test('has its layers apart in the middle of its chapter', () => {
    expect(frameAt(0.5).layerTransforms).toEqual([
      'translateY(-8.600000000000001rem) translateZ(0rem)',
      'translateY(-3.7rem) translateZ(0rem)',
      'translateY(1.2000000000000002rem) translateZ(0rem)',
      'translateY(6.1000000000000005rem) translateZ(0rem)',
    ])
  })

  test('brings the pointed layer forward', () => {
    expect(frameAt(0.5, { hoveredLayerIndex: 1 }).layerTransforms[1]).toBe(
      'translateY(-3.7rem) translateZ(2rem)',
    )
  })

  test('turns only a little with a drag, and leans toward the pointer', () => {
    expect(frameAt(0.5, { turnYawDeg: 90 }).stackTransform).toBe(
      'rotateX(-24deg) rotateY(52deg)',
    )
    expect(
      frameAt(0.5, { pointer: { horizontal: 1, vertical: -1 } }).stackTransform,
    ).toBe('rotateX(-21deg) rotateY(38deg)')
  })
})

/**
 * A layer's CSS worked out as the browser would, at `share`: its custom
 * properties and `var()`s filled in, `clamp()` and `min()` as in CSS.
 */
function toLayerYRem(css: string, share: number, layerIndex: number) {
  const declarations = Object.fromEntries(
    css.split(';').map((declaration) => {
      const colon = declaration.indexOf(':')
      return [declaration.slice(0, colon), declaration.slice(colon + 1)]
    }),
  )
  const known: Record<string, string> = {
    '--chapter-share': String(share),
    '--layer-index': String(layerIndex),
    '--layer-count': '4',
  }
  const fill = (value: string): string =>
    value.replace(
      /var\((--[a-z-]+)\)/g,
      (_, name: string) =>
        `(${known[name] ?? fill(declarations[name] ?? 'NaN')})`,
    )
  const transform = fill(declarations.transform ?? '')
  const yExpression =
    /^translateY\(calc\((.*) \* 1rem\)\) translateZ\(0rem\)$/.exec(
      transform,
    )?.[1] ?? 'NaN'
  return Number(
    runInNewContext(yExpression, {
      clamp: (low: number, value: number, high: number) =>
        Math.min(high, Math.max(low, value)),
      min: Math.min,
    }),
  )
}

test("the CSS of a layer opening in its chapter is the drive's, anywhere in it", () => {
  const css = toOpeningLayerCss()
  for (const share of [0, 0.05, 0.13, 0.25, 0.5, 0.84, 0.95, 1]) {
    frameAt(share).layerTransforms.forEach((transform, layerIndex) => {
      const yRem = Number(/translateY\((-?[\d.e-]+)rem\)/.exec(transform)?.[1])
      expect(toLayerYRem(css, share, layerIndex)).toBeCloseTo(yRem, 9)
    })
  }
})
