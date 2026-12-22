import type { BlockSettings } from '../../features/block/block-settings'
import {
  type PosedChapter,
  RESTING_MOTION,
  toSceneFrame,
} from '../../features/block/to-scene-frame'
import { IMMERSIVE_MEDIA_QUERY } from './immersive-media-query'
import type { StageChapter } from './stage-chapter'

/**
 * Where the drive will first put the stage and the Block, as CSS, so the
 * server's page shows them there before any script (ADR 0012): the opening's,
 * or those of the chapter the page lands on (`arrival-script.tsx`, or the
 * anchor without scripts). The drive writes the same to the elements' `style`, which wins.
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
  const rules = chapters.map(({ id, scrollRangeStart }, chapterIndex) => {
    const { stageTransform, blockTransform } = toSceneFrame({
      progress: scrollRangeStart,
      chapters,
      settings,
      motion: RESTING_MOTION,
    })
    const section = `[id=${JSON.stringify(id)}]`
    const arriving = `body:is(:has(${section}[data-here]),:not(:has([data-here])):has(${section}:target)) `
    const scene = `${chapterIndex === 0 ? '' : arriving}[data-scene="${sceneId}"]`
    return `${scene}{transform:${stageTransform}}${scene} [data-block]{transform:${blockTransform}}`
  })
  // Nothing eases until the drive has placed the Block: an anchor is found
  // after the first style, and the stage would travel to its chapter.
  const stage = `[data-scene="${sceneId}"]`
  const still = `${stage}:not(:has([data-driven])),${stage} [data-block]:not([data-driven]){transition:none}`
  return (
    <style>{`@media ${IMMERSIVE_MEDIA_QUERY}{${still}${rules.join('')}}`}</style>
  )
}
