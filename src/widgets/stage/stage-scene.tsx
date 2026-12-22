import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ComponentProps, RefObject } from 'react'

import { Block } from '../../features/block/block'
import type { BlockFaces, BlockSlab } from '../../features/block/block-face'
import type { BlockArrangement } from '../../features/block/block-pose'
import {
  type BlockSettings,
  PERSPECTIVE_CLASSES,
} from '../../features/block/block-settings'
import type { BlockLayers } from '../../features/block/layer-stack'
import type { BlockScene } from '../../features/block/use-block-drive'
import { useCursorLabel } from '../../features/motion/use-cursor-label'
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
  'immersive:absolute immersive:top-full immersive:left-1/2 immersive:-translate-x-1/2'

/**
 * How far under the Block the navigation goes: the disassembled Block
 * reaches well below its box, and the gallery on a short screen has the slab
 * hint close under it.
 */
const NAVIGATION_GAP_CLASSES: Record<BlockArrangement, string> = {
  block: 'immersive:mt-8',
  disassemble: 'immersive:mt-32',
  layers: 'immersive:mt-8',
  gallery: 'immersive:mt-8 immersive:short:mt-4',
}

/**
 * A short screen has no room under the disassembled Block: the whole stage
 * is drawn smaller and higher (CSS `scale` and `translate`, which leave the
 * drive's `transform` alone).
 */
const SHORT_DISASSEMBLY_CLASSES =
  'immersive:short:scale-80 immersive:short:-translate-y-12'

/**
 * The last chapter of a page puts the Block further right: on a narrow screen
 * it comes back, clear of the chapter index.
 */
const NARROW_CLOSING_CLASSES = 'immersive:narrow-stage:-translate-x-12'

/** The opened layers reach wider than the Block: the same, a step less. */
const NARROW_LAYERS_CLASSES = 'immersive:narrow-stage:-translate-x-8'

/** How the stage as a whole moves aside for what the active chapter shows. */
function toStageShiftClasses(
  arrangement: BlockArrangement,
  isPageClosing: boolean,
): string {
  if (arrangement === 'disassemble') {
    return SHORT_DISASSEMBLY_CLASSES
  }
  if (arrangement === 'layers') {
    return NARROW_LAYERS_CLASSES
  }
  return isPageClosing ? NARROW_CLOSING_CLASSES : ''
}

/**
 * The column of the Block and its navigation. A Block that opens (a project
 * page's) holds its own perspective and stands closer to its navigation.
 */
function toBlockColumnClasses(
  settings: BlockSettings,
  layers: BlockLayers | undefined,
): { gapClass: 5 | 8; perspectiveClass: string; isTight: boolean } {
  return layers === undefined
    ? {
        gapClass: 8,
        perspectiveClass: PERSPECTIVE_CLASSES[settings.perspective],
        isTight: false,
      }
    : {
        gapClass: 5,
        perspectiveClass:
          'immersive:tight-stage:-translate-x-12 immersive:tight-stage:scale-90',
        isTight: true,
      }
}

/** The words under the chapter navigation: the chapter's, or the Stage's. */
function StageHint({ chapterHint }: { chapterHint: string | undefined }) {
  const { immersive } = useMessages()
  return (
    <Text size="sm" color="secondary" className="whitespace-nowrap">
      {chapterHint ?? immersive.stageHint}
    </Text>
  )
}

/** What frames the scene where it is immersive: the index and the bar. */
function StageFrame({
  chapters,
  activeChapterIndex,
  onGoToChapter,
  hasHint,
  hasSlabHint,
  isTight,
}: { isTight: boolean } & ComponentProps<typeof ChapterIndex> &
  ComponentProps<typeof StageProgressBar>) {
  return (
    <>
      <Stack
        className={`hidden immersive:absolute immersive:top-1/2 immersive:right-24 immersive:flex immersive:-translate-y-1/2 ${isTight ? 'immersive:tight-stage:right-4' : ''}`}
      >
        <ChapterIndex
          chapters={chapters}
          activeChapterIndex={activeChapterIndex}
          onGoToChapter={onGoToChapter}
        />
      </Stack>
      <Stack className="hidden immersive:contents">
        <StageProgressBar hasHint={hasHint} hasSlabHint={hasSlabHint} />
      </Stack>
    </>
  )
}

/**
 * The scene of a Stage: in the immersive layout (CSS, `immersive:`) a layer
 * the height of the viewport that sticks to it, with the Block on a stage
 * the drive moves as a whole, the chapter navigation and hint under the
 * Block (always, PLAN resolution 3; the mockup's rotation dial, which it
 * replaces, shows at the opening and the last chapter, and so does the
 * hint), the chapter index on the right and the progress bar along the
 * foot. In the linear layout only the still Block shows, above the chapters.
 * The layer is at least a viewport high: a page still arriving may paint
 * before the chapters give the Stage its height, and it would hang above.
 */
export function StageScene({
  chapters,
  faces,
  slabs,
  blockSettings,
  activeChapterIndex,
  arrangement = 'block',
  scene,
  sceneId,
  stageElementRef,
  onGoToChapter,
  onGoToAdjacentChapter,
  isPage = false,
  phone,
  layers,
}: {
  layers?: BlockLayers | undefined
  isPage?: boolean
  /** Where the Block goes, if anywhere, under 1024px. */
  phone: { scene: string; isBlockBare: boolean }
  chapters: readonly Pick<
    StageChapter,
    'id' | 'eyebrow' | 'indexLabel' | 'hint'
  >[]
  faces: BlockFaces
  slabs: readonly BlockSlab[]
  blockSettings: BlockSettings
  activeChapterIndex: number
  /** How the active chapter lays the Block out. */
  arrangement: BlockArrangement | undefined
  /** Given only once JS knows the layout is immersive: the Block moves. */
  scene: BlockScene | undefined
  sceneId?: string
  stageElementRef: RefObject<HTMLElement | null>
  onGoToChapter: (chapterIndex: number) => void
  onGoToAdjacentChapter: (step: number) => number | undefined
}) {
  const { immersive } = useMessages()
  const blockCursorLabel = useCursorLabel('block', immersive.blockCursorLabel)
  const slabCursorLabel = useCursorLabel('slab', immersive.slabCursorLabel)
  const isOpening = activeChapterIndex === 0
  const isClosing = activeChapterIndex === chapters.length - 1
  const hasHint = isPage || isOpening || isClosing
  const column = toBlockColumnClasses(blockSettings, layers)
  return (
    // Out of the flow while immersive, so it can sit anywhere among the
    // chapters in the reading order, and behind them.
    <Stack
      className={`immersive:pointer-events-auto immersive:absolute immersive:inset-0 immersive:-z-10 immersive:min-h-svh ${phone.scene}`}
    >
      <Stack className="immersive:sticky immersive:top-0 immersive:h-svh immersive:overflow-hidden">
        <Stack
          ref={stageElementRef}
          data-scene={sceneId}
          align="center"
          justify="center"
          gap={8}
          className={`immersive:absolute immersive:inset-0 immersive:transition-[transform,translate,scale] immersive:duration-(--duration-medium-max) immersive:ease-(--ease-move) ${toStageShiftClasses(arrangement, isPage && isClosing)}`}
        >
          <Stack
            align="center"
            gap={column.gapClass}
            className={`relative ${column.perspectiveClass}`}
          >
            <Block
              layers={layers}
              cursorLabel={blockCursorLabel}
              openLabel={slabCursorLabel}
              faces={faces}
              slabs={slabs}
              scene={scene}
              stageRef={stageElementRef}
              settings={blockSettings}
              isBareOnPhones={phone.isBlockBare}
              chapterFaceIndex={isPage ? activeChapterIndex - 1 : undefined}
            />
            <Stack
              align="center"
              gap={2}
              className={`hidden immersive:flex immersive:animate-fade ${isPage ? 'entrance-delay-200' : ''} ${hasHint ? '' : `${NAVIGATION_BESIDE_FLOW_CLASSES} ${NAVIGATION_GAP_CLASSES[arrangement]}`}`}
            >
              <ChapterNavigation
                isPage={isPage}
                chapters={chapters}
                activeChapterIndex={activeChapterIndex}
                onGoToAdjacentChapter={onGoToAdjacentChapter}
              />
              {hasHint && (
                <StageHint chapterHint={chapters[activeChapterIndex]?.hint} />
              )}
            </Stack>
          </Stack>
        </Stack>
        <StageFrame
          chapters={chapters}
          activeChapterIndex={activeChapterIndex}
          onGoToChapter={onGoToChapter}
          hasHint={isOpening && !isPage}
          hasSlabHint={arrangement === 'gallery'}
          isTight={column.isTight}
        />
      </Stack>
    </Stack>
  )
}
