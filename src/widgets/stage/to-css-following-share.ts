import { ease } from '../../features/block/to-scene-frame'

/** A number in a frame's value, with the unit right after it. */
const NUMBER_PATTERN = /(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)([a-z%]*)/g

/**
 * How far through its chapter the reader is (0–1), and the same eased as the
 * frames ease it (`1 - (1 - share)³`), for the CSS that follows the reader.
 */
export const CHAPTER_SHARE_PROPERTY = '--chapter-share'
export const CHAPTER_EASED_PROPERTY = '--chapter-eased'
/** The Stage's progress (0–1) as `toStageProgress` reads it, which the arrival script writes. */
export const STAGE_PROGRESS_PROPERTY = '--stage-progress'

/** What the eased share is halfway through the chapter. */
const EASED_AT_HALF = ease(0.5)
const SAMPLE_TOLERANCE = 1e-6

function readNumbers(value: string): number[] {
  return Array.from(value.matchAll(NUMBER_PATTERN), (match) => Number(match[1]))
}

function toShape(value: string): string {
  return value.replace(NUMBER_PATTERN, '#$2')
}

/** The property a number follows, from where it is halfway through. */
function toFollowedProperty(halfwayShare: number): string {
  if (Math.abs(halfwayShare - 0.5) < SAMPLE_TOLERANCE) {
    return CHAPTER_SHARE_PROPERTY
  }
  if (Math.abs(halfwayShare - EASED_AT_HALF) < SAMPLE_TOLERANCE) {
    return CHAPTER_EASED_PROPERTY
  }
  throw new Error('A frame number moves neither with the share nor eased')
}

/**
 * A frame's value as CSS that follows the reader through the chapter, from
 * the value at its start, halfway and at its end (`toChapterSceneFrame`):
 * every number in a frame moves with the share or with the eased share, so
 * each one becomes `calc()` on the property it follows, and one that stays
 * stays as it is.
 */
export function toCssFollowingShare(
  samples: readonly [atStart: string, halfway: string, atEnd: string],
): string {
  const [atStart, halfway, atEnd] = samples
  if (
    toShape(halfway) !== toShape(atStart) ||
    toShape(atEnd) !== toShape(atStart)
  ) {
    throw new Error('A frame changes its functions within a chapter')
  }
  const halfwayNumbers = readNumbers(halfway)
  const endNumbers = readNumbers(atEnd)
  let numberIndex = 0
  return atStart.replace(
    NUMBER_PATTERN,
    (written, digits: string, unit: string) => {
      const start = Number(digits)
      const span = (endNumbers[numberIndex] ?? start) - start
      const halfwaySpan = (halfwayNumbers[numberIndex] ?? start) - start
      numberIndex += 1
      if (Math.abs(span) < SAMPLE_TOLERANCE) {
        return written
      }
      const property = toFollowedProperty(halfwaySpan / span)
      return `calc(${written} + ${String(span)}${unit} * var(${property}))`
    },
  )
}

/**
 * The share and the eased share of the chapter from `scrollRangeStart` to
 * `scrollRangeEnd`, on the Stage's progress; at the chapter's start until the
 * arrival script writes it.
 */
export function toChapterShareDeclarations({
  scrollRangeStart,
  scrollRangeEnd,
}: {
  scrollRangeStart: number
  scrollRangeEnd: number
}): string {
  if (scrollRangeEnd <= scrollRangeStart) {
    return `${CHAPTER_SHARE_PROPERTY}:0;${CHAPTER_EASED_PROPERTY}:0`
  }
  const start = String(scrollRangeStart)
  const length = String(scrollRangeEnd - scrollRangeStart)
  const rest = `(1 - var(${CHAPTER_SHARE_PROPERTY}))`
  return `${CHAPTER_SHARE_PROPERTY}:clamp(0, (var(${STAGE_PROGRESS_PROPERTY}, ${start}) - ${start}) / ${length}, 1);${CHAPTER_EASED_PROPERTY}:calc(1 - ${rest} * ${rest} * ${rest})`
}
