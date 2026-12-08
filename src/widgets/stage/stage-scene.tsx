import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { RefObject } from 'react'

import { Block } from '../../features/block/block'
import type { BlockFaces, BlockSlab } from '../../features/block/block-face'
import {
  type BlockSettings,
  PERSPECTIVE_CLASSES,
} from '../../features/block/block-settings'
import type { BlockScene } from '../../features/block/use-block-drive'
import { useMessages } from '../../shared/i18n/use-messages'
import { ChapterIndex } from './chapter-index'
import { ChapterNavigation } from './chapter-navigation'
import type { StageChapter } from './stage-chapter'
import { StageProgressBar } from './stage-progress-bar'

/**
 * Where the navigation sits when no hint goes with it: just under the Block,
 * out of the flow, so the Block stays centred (the mockup centres the Block
 * with its dial only where the dial shows).
 */
const NAVIGATION_BESIDE_FLOW_CLASSES =
  'immersive:absolute immersive:top-full immersive:left-1/2 immersive:mt-8 immersive:-translate-x-1/2'

/**
 * The scene of a Stage: in the immersive layout (CSS, `immersive:`) a layer
 * the height of the viewport that sticks to it, with the Block on a stage
 * the drive moves as a whole, the chapter navigation and hint under the
 * Block (always, PLAN resolution 3; the mockup's rotation dial, which it
 * replaces, shows at the opening and the last chapter, and so does the
 * hint), the chapter index on the right and the progress bar along the
 * foot. In the linear layout only the still Block shows, above the chapters.
 */
export function StageScene({
  chapters,
  faces,
  slabs,
  blockSettings,
  activeChapterIndex,
  isGallery,
  scene,
  stageElementRef,
  onGoToChapter,
  onGoToAdjacentChapter,
}: {
  chapters: readonly Pick<StageChapter, 'id' | 'eyebrow'>[]
  faces: BlockFaces
  slabs: readonly BlockSlab[]
  blockSettings: BlockSettings
  activeChapterIndex: number
  /** Whether the active chapter lays the Block out as the gallery. */
  isGallery: boolean
  /** Given only once JS knows the layout is immersive: the Block moves. */
  scene: BlockScene | undefined
  stageElementRef: RefObject<HTMLElement | null>
  onGoToChapter: (chapterIndex: number) => void
  onGoToAdjacentChapter: (step: number) => number | undefined
}) {
  const { immersive } = useMessages()
  const isOpening = activeChapterIndex === 0
  const hasHint = isOpening || activeChapterIndex === chapters.length - 1
  return (
    <Stack className="immersive:sticky immersive:top-0 immersive:col-start-1 immersive:row-start-1 immersive:h-svh immersive:self-start immersive:overflow-hidden">
      <Stack
        ref={stageElementRef}
        align="center"
        justify="center"
        gap={8}
        className="immersive:absolute immersive:inset-0 immersive:transition-transform immersive:duration-(--duration-medium-max) immersive:ease-(--ease-move)"
      >
        <Stack
          align="center"
          gap={8}
          className={`relative ${PERSPECTIVE_CLASSES[blockSettings.perspective]}`}
        >
          <Block
            faces={faces}
            slabs={slabs}
            scene={scene}
            stageRef={stageElementRef}
            settings={blockSettings}
          />
          <Stack
            align="center"
            gap={2}
            className={`hidden immersive:flex immersive:animate-fade ${hasHint ? '' : NAVIGATION_BESIDE_FLOW_CLASSES}`}
          >
            <ChapterNavigation
              chapters={chapters}
              activeChapterIndex={activeChapterIndex}
              onGoToAdjacentChapter={onGoToAdjacentChapter}
            />
            {hasHint && (
              <Text size="sm" color="secondary" className="whitespace-nowrap">
                {immersive.stageHint}
              </Text>
            )}
          </Stack>
        </Stack>
      </Stack>
      <Stack className="hidden immersive:absolute immersive:top-1/2 immersive:right-24 immersive:flex immersive:-translate-y-1/2">
        <ChapterIndex
          chapters={chapters}
          activeChapterIndex={activeChapterIndex}
          onGoToChapter={onGoToChapter}
        />
      </Stack>
      <Stack className="hidden immersive:contents">
        <StageProgressBar hasHint={isOpening} hasSlabHint={isGallery} />
      </Stack>
    </Stack>
  )
}
