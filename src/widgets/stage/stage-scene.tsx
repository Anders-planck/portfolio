import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useRef,
} from 'react'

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
import {
  hasChapterHint,
  STAGE_SHIFT_CLASSES,
  toStageShift,
} from './stage-arrival'
import type { StageChapter } from './stage-chapter'
import { StageProgressBar } from './stage-progress-bar'
import { usePortraitRoom } from './use-portrait-room'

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

/**
 * The chapter navigation and the hint, in the column under the Block; without
 * a hint they leave the column, so the Block stays centred.
 */
function UnderBlock({
  isPage,
  chapters,
  activeChapterIndex,
  arrangement,
  onGoToAdjacentChapter,
}: {
  isPage: boolean
  arrangement: BlockArrangement
  chapters: readonly Pick<StageChapter, 'id' | 'eyebrow' | 'hint'>[]
  activeChapterIndex: number
  onGoToAdjacentChapter: (step: number) => number | undefined
}) {
  const hasHint = hasChapterHint(activeChapterIndex, chapters.length, isPage)
  return (
    <Stack
      align="center"
      gap={2}
      className={`hidden immersive:flex immersive:animate-fade immersive:arriving-beside:invisible immersive:arriving-beside:absolute ${isPage ? 'entrance-delay-200' : ''} ${hasHint ? '' : `${NAVIGATION_BESIDE_FLOW_CLASSES} ${NAVIGATION_GAP_CLASSES[arrangement]}`}`}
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
  )
}

/**
 * The index fades out over the gallery, where its entries lie on the slabs
 * (the ‹ › control moves instead), and comes back while it has focus. Only
 * the immersive layout shows it, so reduced motion never sees the fade.
 */
const INDEX_FADE_CLASSES =
  'transition-opacity duration-(--duration-medium) ease-(--ease-move) focus-within:pointer-events-auto focus-within:opacity-100 index-arriving-gallery:pointer-events-none index-arriving-gallery:opacity-0'

/**
 * What frames the scene where it is immersive: the index and the bar. On a
 * narrow stage the index stands nearer the edge, clear of the Block's faces
 * (a project page's tight one has its own place).
 */
function StageFrame({
  chapters,
  activeChapterIndex,
  onGoToChapter,
  hasHint,
  portrait,
  isOverGallery,
  isTight,
}: {
  isTight: boolean
  isOverGallery: boolean
  portrait: ReactNode
} & ComponentProps<typeof ChapterIndex> &
  Omit<ComponentProps<typeof StageProgressBar>, 'hasSlabHint'>) {
  const portraitSlotRef = useRef<HTMLDivElement>(null)
  usePortraitRoom(portraitSlotRef, chapters, activeChapterIndex)
  return (
    <>
      <Stack
        {...(isOverGallery && { 'data-over-gallery': '' })}
        className={`hidden immersive:absolute immersive:top-1/2 immersive:right-frame immersive:flex immersive:-translate-y-1/2 ${isTight ? 'immersive:tight-stage:right-4' : 'immersive:narrow-stage:right-12'} ${INDEX_FADE_CLASSES} ${isOverGallery ? 'pointer-events-none opacity-0' : ''}`}
      >
        <ChapterIndex
          chapters={chapters}
          activeChapterIndex={activeChapterIndex}
          onGoToChapter={onGoToChapter}
        />
      </Stack>
      <Stack className="hidden immersive:contents">
        <StageProgressBar
          hasHint={hasHint}
          hasPortrait={portrait !== undefined}
          hasSlabHint={isOverGallery}
        />
      </Stack>
      {portrait !== undefined && (
        <Stack
          ref={portraitSlotRef}
          className="hidden *:origin-bottom-left *:scale-(--ritratto-scale) immersive:contents"
        >
          {portrait}
        </Stack>
      )}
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
  portrait,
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
  /** The portrait, placed by the page on the frame's bottom edge. */
  portrait?: ReactNode
}) {
  const { immersive } = useMessages()
  const blockCursorLabel = useCursorLabel('block', immersive.blockCursorLabel)
  const slabCursorLabel = useCursorLabel('slab', immersive.slabCursorLabel)
  const isOpening = activeChapterIndex === 0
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
          data-shift={toStageShift(
            arrangement,
            isPage && activeChapterIndex === chapters.length - 1,
          )}
          align="center"
          justify="center"
          gap={8}
          className={`immersive:absolute immersive:inset-0 immersive:transition-[transform,translate,scale] immersive:duration-(--duration-medium-max) immersive:ease-(--ease-move) ${STAGE_SHIFT_CLASSES}`}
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
              isBareWhenLinear={phone.isBlockBare}
              chapterFaceIndex={isPage ? activeChapterIndex - 1 : undefined}
            />
            <UnderBlock
              isPage={isPage}
              chapters={chapters}
              activeChapterIndex={activeChapterIndex}
              arrangement={arrangement}
              onGoToAdjacentChapter={onGoToAdjacentChapter}
            />
          </Stack>
        </Stack>
        <StageFrame
          chapters={chapters}
          activeChapterIndex={activeChapterIndex}
          onGoToChapter={onGoToChapter}
          hasHint={isOpening && !isPage}
          portrait={portrait}
          isOverGallery={arrangement === 'gallery'}
          isTight={column.isTight}
        />
      </Stack>
    </Stack>
  )
}
