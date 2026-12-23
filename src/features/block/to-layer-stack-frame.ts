import type { SceneMotion } from './to-scene-frame'

/** The opened Block of a project page (mockup ProgettoView, `renderVals`). */
const STACK = {
  pitchDeg: 24,
  leanPitchDeg: 3,
  yawDeg: 32,
  leanYawDeg: 6,
  turnLimitDeg: 20,
  layerStepRem: 3,
  openGapRem: 1.9,
  centreRem: -1.25,
  hoverDepthRem: 2,
}
/** How fast the layers come apart after the chapter starts and close before it ends. */
const OPENS_PER_CHAPTER = 4
const CLOSES_PER_CHAPTER = 6

function toOpenShare(share: number): number {
  const linear = Math.max(
    0,
    Math.min(1, share * OPENS_PER_CHAPTER, (1 - share) * CLOSES_PER_CHAPTER),
  )
  return 1 - (1 - linear) ** 3
}

/** Where a layer sits: `openShare` 0 closed, 1 apart; lifted while pointed at. */
function toLayerTransform({
  layerIndex,
  layerCount,
  openShare,
  isHovered,
}: {
  layerIndex: number
  layerCount: number
  openShare: number
  isHovered: boolean
}): string {
  const step = STACK.layerStepRem + openShare * STACK.openGapRem
  const fromMiddle = layerIndex - (layerCount - 1) / 2
  const yRem = fromMiddle * step + STACK.centreRem
  return `translateY(${String(yRem)}rem) translateZ(${String(isHovered ? STACK.hoverDepthRem : 0)}rem)`
}

/**
 * A layer of the opening chapter as CSS declarations, from the same numbers
 * as `toLayerTransform` at rest: where the drive puts it at the reader's
 * place in the chapter (`--chapter-share`), for the server's first paint
 * (`opening-frame-style.tsx`). The layer gives `--layer-index` and
 * `--layer-count`; the eased opening is worked out once, in `--layer-opening`.
 */
export function toOpeningLayerCss(): string {
  const share = 'var(--chapter-share)'
  const linear = `clamp(0, min(${share} * ${String(OPENS_PER_CHAPTER)}, (1 - ${share}) * ${String(CLOSES_PER_CHAPTER)}), 1)`
  const closed = '(1 - var(--layer-opening))'
  const opening = `(1 - ${closed} * ${closed} * ${closed})`
  const step = `(${String(STACK.layerStepRem)} + ${opening} * ${String(STACK.openGapRem)})`
  const fromMiddle = '(var(--layer-index) - (var(--layer-count) - 1) / 2)'
  return `--layer-opening:${linear};transform:translateY(calc((${fromMiddle} * ${step} + ${String(STACK.centreRem)}) * 1rem)) translateZ(0rem)`
}

/**
 * The stack of layers in one frame (pure): it leans toward the pointer, a drag
 * turns it only a little, and its layers come apart while its chapter is read.
 */
export function toLayerStackFrame({
  isOpen,
  share,
  layerCount,
  motion,
  isFollowingPointer,
}: {
  isOpen: boolean
  share: number
  layerCount: number
  motion: Pick<
    SceneMotion,
    'pointer' | 'turnYawDeg' | 'dragPitchDeg' | 'hoveredLayerIndex'
  >
  isFollowingPointer: boolean
}): { stackTransform: string; layerTransforms: string[] } {
  const pointer = isFollowingPointer ? motion.pointer : undefined
  const pitchDeg =
    -STACK.pitchDeg -
    (pointer?.vertical ?? 0) * STACK.leanPitchDeg +
    motion.dragPitchDeg
  const turnDeg = Math.max(
    -STACK.turnLimitDeg,
    Math.min(STACK.turnLimitDeg, motion.turnYawDeg),
  )
  const yawDeg =
    STACK.yawDeg + (pointer?.horizontal ?? 0) * STACK.leanYawDeg + turnDeg
  const openShare = isOpen ? toOpenShare(share) : 0
  return {
    stackTransform: `rotateX(${String(pitchDeg)}deg) rotateY(${String(yawDeg)}deg)`,
    layerTransforms: Array.from({ length: layerCount }, (_, layerIndex) =>
      toLayerTransform({
        layerIndex,
        layerCount,
        openShare,
        isHovered: motion.hoveredLayerIndex === layerIndex,
      }),
    ),
  }
}
