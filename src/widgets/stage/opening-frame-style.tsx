import type { BlockSettings } from '../../features/block/block-settings'
import { toOpeningLayerCss } from '../../features/block/to-layer-stack-frame'
import {
  type PartFrame,
  type PosedChapter,
  RESTING_MOTION,
  type SceneFrame,
  toChapterSceneFrame,
} from '../../features/block/to-scene-frame'
import { IMMERSIVE_MEDIA_QUERY } from './immersive-media-query'
import type { StageChapter } from './stage-chapter'
import {
  toChapterShareDeclarations,
  toCssFollowingShare,
} from './to-css-following-share'

/** A part's frame as CSS, from its three samples. */
function toPartCss(parts: readonly [PartFrame, PartFrame, PartFrame]): string {
  const [atStart, halfway, atEnd] = parts
  return `transform:${toCssFollowingShare([atStart.transform, halfway.transform, atEnd.transform])};opacity:${toCssFollowingShare([String(atStart.opacity), String(halfway.opacity), String(atEnd.opacity)])}`
}

/**
 * A chapter's frame as CSS rules under `scene`: the stage, the Block, its five
 * face slots and its two caps (in that order, `block-shape.tsx`), each
 * following the reader through the chapter.
 */
function toFrameRules(
  scene: string,
  frames: readonly [SceneFrame, SceneFrame, SceneFrame],
): string[] {
  const [atStart, halfway, atEnd] = frames
  const toParts = (frame: SceneFrame) => [...frame.faces, ...frame.caps]
  const [halfwayParts, endParts] = [toParts(halfway), toParts(atEnd)]
  const parts = toParts(atStart).map((part, partIndex) => {
    const samples = [
      part,
      halfwayParts[partIndex] ?? part,
      endParts[partIndex] ?? part,
    ] as const
    return `${scene} [data-block]>:nth-child(${String(partIndex + 1)}){${toPartCss(samples)}}`
  })
  return [
    `${scene}{transform:${toCssFollowingShare([atStart.stageTransform, halfway.stageTransform, atEnd.stageTransform])}}`,
    `${scene} [data-block]{transform:${toCssFollowingShare([atStart.blockTransform, halfway.blockTransform, atEnd.blockTransform])}}`,
    ...parts,
  ]
}

/**
 * Where the drive will first put the stage and the Block, as CSS, so the
 * server's page shows them there before any script (ADR 0012): the opening's,
 * or those of the chapter the page lands on (`arrival-script.tsx`, or the
 * anchor without scripts), at the reader's place in it (the Stage's progress,
 * which the arrival script writes). The drive writes the same to the elements'
 * `style`, which wins. The parts hold the whole frame, as the drive's do: the
 * depth the rest classes give the faces and the caps goes. The layers of a
 * project page's opening chapter come apart as the drive opens them.
 */
export function OpeningFrameStyle({
  sceneId,
  chapters,
  settings,
}: {
  /** The `data-scene` of the stage that moves. */
  sceneId: string
  /** The chapters' anchors and places on the scroll, with their poses. */
  chapters: readonly (PosedChapter & Pick<StageChapter, 'id'>)[]
  settings: BlockSettings
}) {
  const rules = chapters.flatMap((chapter, chapterIndex) => {
    // Sampled at the chapter's start, halfway and at its end.
    const frameAt = (share: number) =>
      toChapterSceneFrame({
        chapterIndex,
        share,
        chapters,
        settings,
        motion: RESTING_MOTION,
      })
    const section = `[id=${JSON.stringify(chapter.id)}]`
    const arriving = `body:is(:has(${section}[data-here]),:not(:has([data-here])):has(${section}:target)) `
    const scene = `${chapterIndex === 0 ? '' : arriving}[data-scene="${sceneId}"]`
    return [
      `${scene}{${toChapterShareDeclarations(chapter)}}`,
      ...toFrameRules(scene, [frameAt(0), frameAt(0.5), frameAt(1)]),
      ...(chapter.blockPose.arrangement === 'layers'
        ? [`${scene} [data-layer]{${toOpeningLayerCss()}}`]
        : []),
    ]
  })
  // Nothing eases until the drive has placed the Block: an anchor is found
  // after the first style, and the stage would travel to its chapter.
  const stage = `[data-scene="${sceneId}"]`
  const still = `${stage}:not(:has([data-driven])),${stage} [data-block]:not([data-driven]){transition:none}`
  const placed = `${stage} [data-block]>*>*{translate:none}`
  return (
    <style>{`@media ${IMMERSIVE_MEDIA_QUERY}{:root:not([data-no-scripts]){${still}${placed}${rules.join('')}}}`}</style>
  )
}
