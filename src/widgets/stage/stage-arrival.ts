import type { BlockArrangement } from '../../features/block/block-pose'

/** How the whole stage moves aside for what a chapter shows. */
export type StageShift = 'disassemble' | 'layers' | 'closing'

export function toStageShift(
  arrangement: BlockArrangement | undefined,
  isPageClosing: boolean,
): StageShift | undefined {
  if (arrangement === 'disassemble' || arrangement === 'layers') {
    return arrangement
  }
  return isPageClosing ? 'closing' : undefined
}

/**
 * The shifts, with their media conditions. The `shift-*` variants
 * (`globals.css`) hold them for the chapter being read and, before the drive
 * runs, for the chapter the server's page lands on.
 *
 * A short screen has no room under the disassembled Block: the whole stage is
 * drawn smaller and higher (CSS `scale` and `translate`, which leave the
 * drive's `transform` alone). The opened layers, and the last chapter of a
 * page, reach further right: on a narrow screen the stage comes back, clear of
 * the chapter index.
 */
export const STAGE_SHIFT_CLASSES =
  'immersive:short:shift-disassemble:scale-80 immersive:short:shift-disassemble:-translate-y-12 immersive:narrow-stage:shift-layers:-translate-x-8 immersive:narrow-stage:shift-closing:-translate-x-12'

/**
 * Whether a chapter keeps the hint under the Block: every one of a page, else
 * the opening and the last. Without it the navigation leaves the column.
 */
export function hasChapterHint(
  chapterIndex: number,
  chapterCount: number,
  isPage: boolean,
): boolean {
  return isPage || chapterIndex === 0 || chapterIndex === chapterCount - 1
}

/**
 * What a chapter's section says of the scene it brings (`data-arrival`), for
 * the CSS that lays the scene out before any script runs.
 */
export function toArrival(
  chapters: readonly { blockPose: { arrangement: BlockArrangement } }[],
  chapterIndex: number,
  isPage: boolean,
): string {
  return [
    hasChapterHint(chapterIndex, chapters.length, isPage)
      ? undefined
      : 'beside',
    // Its slabs lie in a row without the room around the Block.
    chapters[chapterIndex]?.blockPose.arrangement === 'gallery'
      ? 'gallery'
      : undefined,
    toStageShift(
      chapters[chapterIndex]?.blockPose.arrangement,
      isPage && chapterIndex === chapters.length - 1,
    ),
  ]
    .filter((flag) => flag !== undefined)
    .join(' ')
}
