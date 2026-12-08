/** A word and where its box starts, as the browser laid it out. */
export interface MeasuredWord {
  text: string
  top: number
}

/** Boxes of one line start within a pixel or two of each other. */
const SAME_LINE_TOLERANCE_PX = 2

/** Groups measured words into the lines they were laid out on. */
export function toLines(words: readonly MeasuredWord[]): string[] {
  const lines: { top: number; words: string[] }[] = []
  for (const word of words) {
    const line = lines.at(-1)
    if (
      line !== undefined &&
      Math.abs(word.top - line.top) <= SAME_LINE_TOLERANCE_PX
    ) {
      line.words.push(word.text)
    } else {
      lines.push({ top: word.top, words: [word.text] })
    }
  }
  return lines.map((line) => line.words.join(' '))
}
