/** Where the reader is: a chapter and how far into it the reading line is. */
export interface ReadingPosition {
  chapterIndex: number
  /** 0 at the chapter's top, 1 at its bottom. */
  shareWithin: number
}

/** A chapter section as `getBoundingClientRect` places it. */
interface SectionPlacement {
  topPx: number
  heightPx: number
}

/**
 * The reading position: the chapter under the reading line (`linePx` down the
 * viewport) and how far into it that line is. Undefined above or below every
 * chapter.
 */
export function toReadingPosition(
  sections: readonly SectionPlacement[],
  linePx: number,
): ReadingPosition | undefined {
  const chapterIndex = sections.findIndex(
    ({ topPx, heightPx }) => topPx <= linePx && linePx < topPx + heightPx,
  )
  const section = sections[chapterIndex]
  if (section === undefined || section.heightPx <= 0) {
    return undefined
  }
  return {
    chapterIndex,
    shareWithin: (linePx - section.topPx) / section.heightPx,
  }
}

/**
 * The window scroll that brings the same point of a chapter back under the
 * reading line, once a layout change has moved and resized the chapter.
 */
export function toScrollYAtReadingPosition({
  shareWithin,
  sectionTopInDocumentPx,
  sectionHeightPx,
  linePx,
}: {
  shareWithin: number
  sectionTopInDocumentPx: number
  sectionHeightPx: number
  linePx: number
}): number {
  return Math.max(
    0,
    sectionTopInDocumentPx + shareWithin * sectionHeightPx - linePx,
  )
}
