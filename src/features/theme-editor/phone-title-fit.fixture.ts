/**
 * Widths in em of the phone's 5xl words, in Figtree 800 at the site's display
 * tracking (-0.035em), as Chromium's canvas measures them (launch-report-4e).
 */
export const MEASURED_EM: Readonly<Record<string, number>> = {
  Lavori: 2.669,
  Work: 2.355,
  Projets: 3.102,
  Projekte: 3.698,
  Software: 4.062,
  'Engineer.': 4.087,
  'Sviluppatore.': 5.787,
  'Sviluppatrice.': 6.006,
}

/** A measure that knows only the words above; any other is 1em wide. */
export const measureFixtureEm = (word: string) => MEASURED_EM[word] ?? 1

/** A face the tests draw 1.2 times wider than Figtree. */
export const WIDER_FAMILY = 'Inter'

/** The fixture's measure in `family`: Figtree's, or 1.2 times it. */
export const toFixtureMeasureEm =
  (family: string) =>
  (word: string): number =>
    measureFixtureEm(word) * (family === WIDER_FAMILY ? 1.2 : 1)
