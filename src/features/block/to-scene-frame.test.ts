import { expect, test } from 'vitest'

import { FRONT_BLOCK_POSE } from './block-pose'
import { DEFAULT_BLOCK_SETTINGS } from './block-settings'
import {
  type PosedChapter,
  type SceneMotion,
  toChapterPhase,
  toSceneFrame,
} from './to-scene-frame'

const REST: SceneMotion = {
  turnYawDeg: 0,
  dragPitchDeg: 0,
  pointer: undefined,
  hasBeenTurned: false,
  hoveredSlabIndex: undefined,
  hoveredLayerIndex: undefined,
}

function createChapters(poses: PosedChapter['blockPose'][]): PosedChapter[] {
  return poses.map((blockPose, index) => ({
    scrollRangeStart: index / poses.length,
    scrollRangeEnd: (index + 1) / poses.length,
    blockPose,
  }))
}

function frameAt(
  progress: number,
  poses: PosedChapter['blockPose'][],
  motion: SceneMotion = REST,
) {
  return toSceneFrame({
    progress,
    chapters: createChapters(poses),
    settings: DEFAULT_BLOCK_SETTINGS,
    motion,
  })
}

test('a chapter starts where the one before it ends, and the ends hold', () => {
  const chapters = createChapters([FRONT_BLOCK_POSE, FRONT_BLOCK_POSE])
  expect(toChapterPhase(-1, chapters)).toEqual({ chapterIndex: 0, share: 0 })
  expect(toChapterPhase(0.25, chapters)).toEqual({
    chapterIndex: 0,
    share: 0.5,
  })
  expect(toChapterPhase(0.5, chapters)).toEqual({ chapterIndex: 1, share: 0 })
  expect(toChapterPhase(2, chapters)).toEqual({ chapterIndex: 1, share: 1 })
})

test('the chapter turns the Block from its rest turn, linearly or easing out', () => {
  const linear = { ...FRONT_BLOCK_POSE, turnDeg: 100 }
  const easing = { ...linear, turnEasing: 'out' as const }
  expect(frameAt(0.5, [linear]).blockTransform).toBe(
    'rotateX(-14deg) rotateY(70deg) scale(1)',
  )
  expect(frameAt(0.5, [easing]).scrollYawDeg).toBeGreaterThan(70)
  expect(frameAt(1, [easing]).scrollYawDeg).toBe(120)
})

test("the stage takes the chapter's offset", () => {
  const pose = { ...FRONT_BLOCK_POSE, stageOffset: { xRem: 22, yRem: -3 } }
  expect(frameAt(0, [pose]).stageTransform).toBe('translate(22rem, -3rem)')
})

test('the four faces sit round the Block and the fifth slab is hidden', () => {
  const { faces } = frameAt(0, [FRONT_BLOCK_POSE])
  expect(faces).toHaveLength(5)
  expect(faces[1]?.transform).toContain('rotateY(90deg) translateZ(')
  expect(faces.slice(0, 4).map((face) => face.opacity)).toEqual([1, 1, 1, 1])
  expect(faces[4]?.opacity).toBe(0)
})

test("disassembling spreads the faces and fades the caps by the chapter's end", () => {
  const pose = { ...FRONT_BLOCK_POSE, arrangement: 'disassemble' as const }
  const start = frameAt(0, [pose])
  const end = frameAt(1, [pose])
  expect(start.caps[0].opacity).toBe(1)
  expect(end.caps[0].opacity).toBe(0)
  expect(end.faces[0]?.transform).not.toBe(start.faces[0]?.transform)
})

test('the gallery lays five slabs side by side and lifts the hovered one', () => {
  const pose = { ...FRONT_BLOCK_POSE, arrangement: 'gallery' as const }
  const { faces, caps } = frameAt(0, [pose])
  expect(faces.map((face) => face.opacity)).toEqual([1, 1, 1, 1, 1])
  expect(caps[0].opacity).toBe(0)
  expect(faces[2]?.transform).toContain('translateY(0rem) translateZ(0rem)')
  const hovered = frameAt(0, [pose], { ...REST, hoveredSlabIndex: 2 })
  expect(hovered.faces[2]?.transform).toContain(
    'translateY(-1rem) translateZ(5rem) rotateY(0deg)',
  )
})

test('the pointer leans the Block less once it has been turned', () => {
  const pointer = { horizontal: 1, vertical: 0 }
  const fresh = frameAt(0, [FRONT_BLOCK_POSE], { ...REST, pointer })
  const turned = frameAt(0, [FRONT_BLOCK_POSE], {
    ...REST,
    pointer,
    hasBeenTurned: true,
  })
  expect(fresh.blockTransform).toContain('rotateY(50deg)')
  expect(turned.blockTransform).toContain('rotateY(26deg)')
  // The mockup's `kX`: 10° before a turn, 4° after.
  const lowered = { horizontal: 0, vertical: 1 }
  const pitched = frameAt(0, [FRONT_BLOCK_POSE], {
    ...REST,
    pointer: lowered,
    hasBeenTurned: true,
  })
  expect(pitched.blockTransform).toContain('rotateX(-18deg)')
})

test('the face at the front follows the turn', () => {
  expect(frameAt(0, [FRONT_BLOCK_POSE]).frontFaceIndex).toBe(0)
  expect(
    frameAt(0, [FRONT_BLOCK_POSE], { ...REST, turnYawDeg: 90 }).frontFaceIndex,
  ).not.toBe(0)
})

test('a scene with no chapter cannot be drawn', () => {
  expect(() =>
    toSceneFrame({
      progress: 0,
      chapters: [],
      settings: DEFAULT_BLOCK_SETTINGS,
      motion: REST,
    }),
  ).toThrow('at least one chapter')
})
