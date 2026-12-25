/**
 * What the phone holds of the site's 5xl titles (pure). A word never breaks,
 * so the widest word of those titles must fit the phone's column at 5xl.
 *
 * La larghezza dei titoli si controlla solo nel CMS, perché serve il font; il
 * server non la ricontrolla (README.md).
 */

/** The column of a 390 px phone, less its two 16 px margins. */
const PHONE_COLUMN_PX = 358
/** 5xl is the base times the ratio to the sixth step. */
const LARGEST_STEP = 6

/** A word's width in em, in the site's 5xl title face. */
export type MeasureWordEm = (word: string) => number

export interface WidestWord {
  word: string
  widthEm: number
}

/** The widest word of the titles, or null when they have none. */
export function toWidestWord(
  titles: readonly string[],
  measureEm: MeasureWordEm,
): WidestWord | null {
  return titles
    .flatMap((title) => title.split(/\s+/))
    .filter((word) => word !== '')
    .map((word) => ({ word, widthEm: measureEm(word) }))
    .reduce<WidestWord | null>(
      (widest, word) =>
        widest === null || word.widthEm > widest.widthEm ? word : widest,
      null,
    )
}

/** A word `widthEm` wide overflows the phone at the 5xl of this scale. */
export function isWiderThanPhone(
  widthEm: number,
  basePx: number,
  ratio: number,
): boolean {
  return widthEm * basePx * ratio ** LARGEST_STEP > PHONE_COLUMN_PX
}

/** The largest ratio, in hundredths, at which the word still fits. */
export function toLayoutMaxRatio(basePx: number, widthEm: number): number {
  const exact = (PHONE_COLUMN_PX / (widthEm * basePx)) ** (1 / LARGEST_STEP)
  return Math.floor(exact * 100) / 100
}

/**
 * The ratio slider's right end: the layout's limit inside the slider's own
 * range, never past its end nor before its start.
 */
export function toRatioMax(
  basePx: number,
  widthEm: number,
  range: { min: number; max: number },
): number {
  return Math.max(
    range.min,
    Math.min(range.max, toLayoutMaxRatio(basePx, widthEm)),
  )
}
