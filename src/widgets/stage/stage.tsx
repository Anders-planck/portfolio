import { Stack } from '@astryxdesign/core/Stack'
import { useEffect, useMemo, useRef } from 'react'

import type { BlockFaces, BlockSlab } from '../../features/block/block-face'
import {
  type BlockSettings,
  DEFAULT_BLOCK_SETTINGS,
  PAGE_BLOCK_SETTINGS,
} from '../../features/block/block-settings'
import { ChapterSection } from './chapter-section'
import { keepReadingPosition } from './keep-reading-position'
import type { StageChapter } from './stage-chapter'
import { StageScene } from './stage-scene'
import { useChapterNavigation } from './use-chapter-navigation'
import { useImmersiveLayout } from './use-immersive-layout'
import { useStageScene } from './use-stage-scene'

/** The viewport the last chapter keeps after its range, so it can end. */
const TRAILING_VIEWPORTS = 1

/**
 * Where the layout is linear the chapters' column steps aside (`contents`), so
 * the Block can sit between them.
 */
const LINEAR_BLOCK_CLASSES = {
  first: { scene: '', chapters: '', rest: '', isBlockBare: false },
  'after-opening': {
    scene:
      'linear:order-1 linear:my-8 linear:h-92 linear:justify-center linear:motion-safe:animate-fade',
    chapters: 'linear:contents',
    rest: 'linear:order-2',
    isBlockBare: true,
  },
  none: {
    scene: 'linear:hidden',
    chapters: '',
    rest: '',
    isBlockBare: false,
  },
} as const

/**
 * The Stage of an immersive page: its chapters (all in the DOM, with
 * anchors and headings) and the Block. Window scroll, never an inner
 * scroller, so Back, `#chapter` links and Page Up/Down, Space and the arrow
 * keys work as on any page (resolution 2). CSS picks the layout (the
 * `immersive:` variant: wide, fine pointer, motion allowed; resolution 7),
 * so the server renders the right geometry; JS adds the moving Block, the
 * active chapter and the chapter navigation. The scene sticks to the
 * viewport while the chapters scroll over it, from the very top of the
 * page (the header sits over it).
 */
export function Stage({
  chapters,
  faces,
  slabs = [],
  isPage = false,
  blockSettings = isPage ? PAGE_BLOCK_SETTINGS : DEFAULT_BLOCK_SETTINGS,
  linearBlock = 'first',
}: {
  /**
   * Where the layout is linear: the Block before the chapters, after the
   * opening (mockup HomeMobile) or nowhere (PercorsoMobile). Out of `first`,
   * the chapters bring their own spacing.
   */
  linearBlock?: keyof typeof LINEAR_BLOCK_CLASSES
  /**
   * Percorso and a project page: a face per chapter after the opening (ringed
   * while read), the hint in every chapter, and their mockups' column.
   */
  isPage?: boolean
  chapters: readonly StageChapter[]
  faces: BlockFaces
  /** The gallery's slabs, for a Stage with a `gallery` chapter. */
  slabs?: readonly BlockSlab[]
  /** The scene's Block settings (cms-scena); the mockup's by default. */
  blockSettings?: BlockSettings
}) {
  const isImmersive = useImmersiveLayout()
  const { stageRef, scrollRanges, activeChapterIndex, scene } = useStageScene(
    chapters,
    isImmersive,
  )
  const stageElementRef = useRef<HTMLElement>(null)
  const chaptersRef = useRef<HTMLElement>(null)
  const chapterIds = useMemo(
    () => chapters.map((chapter) => chapter.id),
    [chapters],
  )
  const { goToChapter, goToAdjacentChapter } = useChapterNavigation(
    chapterIds,
    activeChapterIndex,
  )
  useEffect(() => {
    const chapterSections = chaptersRef.current
    return chapterSections === null
      ? undefined
      : keepReadingPosition(chapterSections)
  }, [])

  return (
    <Stack
      ref={stageRef}
      gap={linearBlock === 'first' ? 10 : 0}
      {...(isPage && { 'data-cursor-page': true })}
      className="immersive:-mt-header immersive:grid immersive:gap-0"
    >
      <StageScene
        chapters={chapters}
        faces={faces}
        slabs={slabs}
        blockSettings={blockSettings}
        isPage={isPage}
        activeChapterIndex={activeChapterIndex}
        arrangement={chapters[activeChapterIndex]?.blockPose.arrangement}
        scene={scene}
        stageElementRef={stageElementRef}
        linear={LINEAR_BLOCK_CLASSES[linearBlock]}
        onGoToChapter={goToChapter}
        onGoToAdjacentChapter={goToAdjacentChapter}
      />
      <Stack
        ref={chaptersRef}
        gap={linearBlock === 'first' ? 10 : 0}
        className={`${LINEAR_BLOCK_CLASSES[linearBlock].chapters} immersive:pointer-events-none immersive:col-start-1 immersive:row-start-1 immersive:gap-0`}
      >
        {chapters.map((chapter, chapterIndex) => (
          <ChapterSection
            key={chapter.id}
            orderClassName={
              chapterIndex === 0 ? '' : LINEAR_BLOCK_CLASSES[linearBlock].rest
            }
            chapter={chapter}
            chapterIndex={chapterIndex}
            isPage={isPage}
            isActive={chapterIndex === activeChapterIndex}
            lengthInViewports={
              (scrollRanges[chapterIndex]?.lengthInViewports ?? 1) +
              (chapterIndex === chapters.length - 1 ? TRAILING_VIEWPORTS : 0)
            }
          />
        ))}
      </Stack>
    </Stack>
  )
}
