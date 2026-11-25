/**
 * The chapter list with one chapter moved one place up (-1) or down (+1)
 * (pure): the keyboard reorder of resolution 18. A move past either end
 * leaves the list as it is.
 */
export function toMovedChapters<Chapter>(
  chapters: readonly Chapter[],
  chapterIndex: number,
  step: -1 | 1,
): Chapter[] {
  const target = chapterIndex + step
  const moved = chapters[chapterIndex]
  const swapped = chapters[target]
  if (moved === undefined || swapped === undefined) {
    return [...chapters]
  }
  return chapters.map((chapter, index) => {
    if (index === chapterIndex) {
      return swapped
    }
    return index === target ? moved : chapter
  })
}
