import { Stack } from '@astryxdesign/core/Stack'
import { type ReactNode, useId, useMemo, useRef } from 'react'

import type { BlockFaces, BlockSlab } from '../../features/block/block-face'
import {
  type BlockSettings,
  DEFAULT_BLOCK_SETTINGS,
  PAGE_BLOCK_SETTINGS,
} from '../../features/block/block-settings'
import type { BlockLayers } from '../../features/block/layer-stack'
import { ChapterSection } from './chapter-section'
import { useKeptReadingPosition } from './keep-reading-position'
import { OpeningFrameStyle } from './opening-frame-style'
import { toArrival } from './stage-arrival'
import type { StageChapter } from './stage-chapter'
import { StageScene } from './stage-scene'
import { useChapterNavigation } from './use-chapter-navigation'
import { useImmersiveLayout } from './use-immersive-layout'
import { useStageScene } from './use-stage-scene'

/** The viewport the last chapter keeps after its range, so it can end. */
const TRAILING_VIEWPORTS = 1

/**
 * The Stage's own mark, where `arrival-script.tsx` writes its progress to the
 * `style` before React hydrates it. Spread, as `Stack` passes the warning's
 * switch on but does not type it.
 */
const STAGE_MARK = { 'data-stage': '', suppressHydrationWarning: true }

/**
 * In the linear layout: where the Block goes, and the spacing (mobile boards;
 * from 1024px, board HomeLineare for Home's).
 */
const PHONE_BLOCK_CLASSES = {
  first: { scene: '', gap: '', isBlockBare: false },
  'after-opening': {
    // From 1024px the linear layout sets the Block beside the opening's text
    // (board HomeLineare), and the chapter after it starts below both.
    scene:
      'lg:linear:col-start-2 lg:linear:row-span-4 lg:linear:row-start-1 lg:linear:self-center lg:linear:[&+section]:mt-12 linear:h-92 linear:justify-center max-lg:my-8 max-lg:motion-safe:animate-fade',
    gap: 'lg:linear:grid lg:linear:grid-cols-[31rem_minmax(0,1fr)] lg:linear:gap-x-12 lg:linear:gap-y-0 lg:linear:pt-12 max-lg:gap-0',
    isBlockBare: true,
  },
  none: { scene: 'max-lg:hidden', gap: 'max-lg:gap-0', isBlockBare: false },
} as const

function toDefaultSettings(isPage: boolean): BlockSettings {
  return isPage ? PAGE_BLOCK_SETTINGS : DEFAULT_BLOCK_SETTINGS
}

interface StageProps {
  /**
   * Under 1024px: the Block before the chapters, after the opening (mockup
   * HomeMobile) or nowhere (PercorsoMobile). Out of `first`, the chapters
   * bring their own spacing.
   */
  phoneBlock?: keyof typeof PHONE_BLOCK_CLASSES
  /**
   * Percorso and a project page: a face per chapter after the opening (ringed
   * while read), the hint in every chapter, and their mockups' column.
   */
  isPage?: boolean
  /** A project page: its mockup's wider column, centred on the height. */
  hasCentredColumn?: boolean
  /** What the Block opens into in a `layers` chapter. */
  layers?: BlockLayers
  chapters: readonly StageChapter[]
  faces: BlockFaces
  /** The gallery's slabs, for a Stage with a `gallery` chapter. */
  slabs?: readonly BlockSlab[]
  /** The scene's Block settings (cms-scena); the mockup's by default. */
  blockSettings?: BlockSettings
  /** The portrait the active chapter shows on the page's bottom edge. */
  renderPortrait?: (chapterIndex: number) => ReactNode
}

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
  hasCentredColumn = false,
  layers,
  blockSettings = toDefaultSettings(isPage),
  phoneBlock = 'first',
  renderPortrait,
}: StageProps) {
  const isImmersive = useImmersiveLayout()
  const {
    stageRef,
    scrollRanges,
    posedChapters,
    activeChapterIndex,
    scene,
    readChapterScrollTop,
  } = useStageScene(chapters, isImmersive)
  const stageElementRef = useRef<HTMLElement>(null)
  const sceneId = useId()
  const chaptersRef = useRef<HTMLElement>(null)
  const chapterIds = useMemo(
    () => chapters.map((chapter) => chapter.id),
    [chapters],
  )
  const { goToChapter, goToAdjacentChapter } = useChapterNavigation(
    chapterIds,
    activeChapterIndex,
    readChapterScrollTop,
  )
  useKeptReadingPosition(chaptersRef)

  const sections = chapters.map((chapter, chapterIndex) => (
    <ChapterSection
      key={chapter.id}
      chapter={chapter}
      chapterIndex={chapterIndex}
      isPage={isPage}
      hasCentredColumn={hasCentredColumn}
      isActive={chapterIndex === activeChapterIndex}
      arrival={toArrival(chapters, chapterIndex, isPage)}
      lengthInViewports={
        (scrollRanges[chapterIndex]?.lengthInViewports ?? 1) +
        (chapterIndex === chapters.length - 1 ? TRAILING_VIEWPORTS : 0)
      }
    />
  ))
  // The reading order phones show: the opening, then its Block.
  const scenePosition = phoneBlock === 'after-opening' ? 1 : 0
  const scenePart = (
    <StageScene
      key="scene"
      chapters={chapters}
      faces={chapters[activeChapterIndex]?.faces ?? faces}
      layers={layers}
      slabs={slabs}
      blockSettings={blockSettings}
      isPage={isPage}
      activeChapterIndex={activeChapterIndex}
      arrangement={chapters[activeChapterIndex]?.blockPose.arrangement}
      scene={scene}
      sceneId={sceneId}
      stageElementRef={stageElementRef}
      phone={PHONE_BLOCK_CLASSES[phoneBlock]}
      onGoToChapter={goToChapter}
      onGoToAdjacentChapter={goToAdjacentChapter}
      portrait={renderPortrait?.(activeChapterIndex)}
    />
  )

  return (
    <Stack
      ref={stageRef}
      {...STAGE_MARK}
      {...(isPage && { 'data-cursor-page': true })}
      className="immersive:-mt-header immersive:relative immersive:isolate"
    >
      <OpeningFrameStyle
        sceneId={sceneId}
        chapters={posedChapters}
        settings={blockSettings}
      />
      <Stack
        ref={chaptersRef}
        gap={10}
        className={`${PHONE_BLOCK_CLASSES[phoneBlock].gap} immersive:pointer-events-none immersive:gap-0`}
      >
        {sections.slice(0, scenePosition)}
        {scenePart}
        {sections.slice(scenePosition)}
      </Stack>
    </Stack>
  )
}
