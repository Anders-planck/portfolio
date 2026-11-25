/**
 * Where each chapter sits in the page's scroll, in whole percent (pure): the
 * mockup's "15–33%". Shares are weights, so the ranges follow from their sum;
 * a hidden chapter takes no scroll, so it gets no range.
 */
export function toScrollRanges(
  chapters: readonly { scrollShare: number; isVisible: boolean }[],
): ({ start: number; end: number } | null)[] {
  const total = chapters
    .filter((chapter) => chapter.isVisible)
    .reduce((sum, chapter) => sum + chapter.scrollShare, 0)
  if (total === 0) {
    return chapters.map(() => null)
  }
  return chapters.map((chapter, chapterIndex) => {
    if (!chapter.isVisible) {
      return null
    }
    const before = chapters
      .slice(0, chapterIndex)
      .filter((earlier) => earlier.isVisible)
      .reduce((sum, earlier) => sum + earlier.scrollShare, 0)
    return {
      start: Math.round((before / total) * 100),
      end: Math.round(((before + chapter.scrollShare) / total) * 100),
    }
  })
}
