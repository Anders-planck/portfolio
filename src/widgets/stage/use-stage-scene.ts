import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { toChapterScrollRanges } from '../../entities/chapter/to-chapter-scroll-ranges'
import { FRONT_BLOCK_POSE } from '../../features/block/block-pose'
import type { BlockScene } from '../../features/block/use-block-drive'
import { reportStageProgress } from '../../shared/stage-progress/stage-progress-store'
import type { StageChapter } from './stage-chapter'
import { toStageProgress } from './to-stage-progress'

/**
 * What drives a Stage's Block: where each chapter sits on the scroll, the
 * chapter the scroll is in, and, in the immersive layout, the scene the
 * Block follows. Put `stageRef` on the element that holds the whole Stage:
 * the progress is how far its top has gone up out of the viewport. The
 * progress also goes to the store the header's counter reads, and is
 * cleared when the Stage leaves or the layout turns linear.
 */
export function useStageScene(
  chapters: readonly StageChapter[],
  isImmersive: boolean,
) {
  const stageRef = useRef<HTMLElement>(null)
  const [activeChapterIndex, setActiveChapterIndex] = useState(0)
  const scrollRanges = useMemo(
    () => toChapterScrollRanges(chapters.map((chapter) => chapter.scrollShare)),
    [chapters],
  )
  const posedChapters = useMemo(
    () =>
      scrollRanges.map((range, chapterIndex) => ({
        ...range,
        id: chapters[chapterIndex]?.id ?? '',
        blockPose: chapters[chapterIndex]?.blockPose ?? FRONT_BLOCK_POSE,
      })),
    [chapters, scrollRanges],
  )
  const readProgress = useCallback(() => {
    const stage = stageRef.current
    if (stage === null) {
      return 0
    }
    const { top, height } = stage.getBoundingClientRect()
    return toStageProgress({
      stageTopPx: top,
      stageHeightPx: height,
      viewportHeightPx: window.innerHeight,
    })
  }, [])
  // The inverse of the progress, at the middle of the chapter's range (the
  // mockups'). The linear layout has no middle: its chapters are not pinned.
  const readChapterScrollTop = useCallback(
    (chapterIndex: number) => {
      const stage = stageRef.current
      const range = scrollRanges[chapterIndex]
      if (!isImmersive || stage === null || range === undefined) {
        return undefined
      }
      const { top, height } = stage.getBoundingClientRect()
      const middle = (range.scrollRangeStart + range.scrollRangeEnd) / 2
      return window.scrollY + top + middle * (height - window.innerHeight)
    },
    [isImmersive, scrollRanges],
  )
  const scene = useMemo(
    (): BlockScene | undefined =>
      isImmersive
        ? {
            readProgress,
            chapters: posedChapters,
            onChapterChange: setActiveChapterIndex,
            onProgressPercent: reportStageProgress,
          }
        : undefined,
    [isImmersive, readProgress, posedChapters],
  )
  useEffect(() => {
    if (!isImmersive) {
      reportStageProgress(undefined)
    }
    return () => {
      reportStageProgress(undefined)
    }
  }, [isImmersive])

  return {
    stageRef,
    scrollRanges,
    posedChapters,
    activeChapterIndex,
    scene,
    readChapterScrollTop,
  }
}
