import { toChapterScrollRanges } from '../../entities/chapter/to-chapter-scroll-ranges'

/** Where a chapter sits on its page's scroll, in whole percent. */
export interface ScrollRangePercents {
  scrollRangeStartPercent: number
  scrollRangeEndPercent: number
}

/**
 * Where each chapter will sit on Home's scroll, in whole percent (pure): the
 * Stage's own rule (`toChapterScrollRanges`) over the visible chapters, so
 * the CMS shows what the page does. A hidden chapter takes no scroll.
 */
export function toScrollRangePercents(
  chapters: readonly { scrollShare: number; isVisible: boolean }[],
): (ScrollRangePercents | null)[] {
  const visibleRanges = toChapterScrollRanges(
    chapters
      .filter((chapter) => chapter.isVisible)
      .map((chapter) => chapter.scrollShare),
  )
  return chapters.map((chapter, chapterIndex) => {
    if (!chapter.isVisible) {
      return null
    }
    const visibleIndex = chapters
      .slice(0, chapterIndex)
      .filter((earlier) => earlier.isVisible).length
    const range = visibleRanges[visibleIndex]
    return range === undefined
      ? null
      : {
          scrollRangeStartPercent: Math.round(range.scrollRangeStart * 100),
          scrollRangeEndPercent: Math.round(range.scrollRangeEnd * 100),
        }
  })
}
