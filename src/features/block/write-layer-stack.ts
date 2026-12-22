import { toLayerStackFrame } from './to-layer-stack-frame'
import type { SceneFrame, SceneMotion } from './to-scene-frame'

/** Turns and opens the stack of layers, where the Block has one. */
export function writeLayerStack(
  {
    stack,
    layers,
  }: { stack: HTMLElement | null; layers: readonly (HTMLElement | null)[] },
  frame: Pick<SceneFrame, 'arrangement' | 'share'>,
  {
    motion,
    isFollowingPointer,
  }: { motion: SceneMotion; isFollowingPointer: boolean },
) {
  if (stack === null) {
    return
  }
  const { stackTransform, layerTransforms } = toLayerStackFrame({
    isOpen: frame.arrangement === 'layers',
    share: frame.share,
    layerCount: layers.filter((layer) => layer !== null).length,
    motion,
    isFollowingPointer,
  })
  stack.style.transform = stackTransform
  layerTransforms.forEach((transform, layerIndex) => {
    layers[layerIndex]?.style.setProperty('transform', transform)
  })
}
