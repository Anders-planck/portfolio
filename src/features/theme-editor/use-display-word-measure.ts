import { useEffect, useState } from 'react'

import { loadDisplayWordMeasure } from './load-display-word-measure'
import type { MeasureWordEm } from './phone-title-fit'

/** Where the measure of the site's 5xl face stands. */
export type DisplayWordMeasure =
  | { kind: 'reading' }
  | { kind: 'ready'; measureEm: MeasureWordEm }
  | { kind: 'failed' }

const READING = { kind: 'reading' } as const

/**
 * The measure of words in `family` drawn as the site's 5xl titles, once the
 * face is loaded; undefined family (not read yet) stays reading.
 */
export function useDisplayWordMeasure(
  family: string | undefined,
): DisplayWordMeasure {
  const [measure, setMeasure] = useState<{
    family: string
    measure: DisplayWordMeasure
  }>()

  useEffect(() => {
    if (family === undefined) {
      return
    }
    let isCurrent = true
    loadDisplayWordMeasure(family).then(
      (measureEm) => {
        if (isCurrent) {
          setMeasure({ family, measure: { kind: 'ready', measureEm } })
        }
      },
      () => {
        if (isCurrent) {
          setMeasure({ family, measure: { kind: 'failed' } })
        }
      },
    )
    return () => {
      isCurrent = false
    }
  }, [family])

  // A measure of another family is not this one's.
  return measure !== undefined && measure.family === family
    ? measure.measure
    : READING
}
