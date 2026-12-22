import { Text } from '@astryxdesign/core/Text'
import { useCallback, useRef } from 'react'

import { useOnStageProgress } from '../../shared/stage-progress/stage-progress-store'

/** The digits of the counter: "007", and where it ends: "/ 100" (not prose). */
const COUNTER_END = ' / 100'
const COUNTER_DIGITS = 3

function toCounterText(percent: number): string {
  return `${String(percent).padStart(COUNTER_DIGITS, '0')}${COUNTER_END}`
}

/**
 * The counter at the end of the header on an immersive Stage (mockup Home):
 * how far through it the reader is, "007 / 100". CSS shows it where there is a
 * Stage, so the server renders it in place and nothing moves over for it.
 * Written to the element as the reader scrolls, not rendered. Decorative: the
 * chapter index says where the reader is.
 */
export function HeaderProgress() {
  const counterRef = useRef<HTMLSpanElement>(null)
  const writePercent = useCallback((percent: number) => {
    if (counterRef.current !== null) {
      counterRef.current.textContent = toCounterText(percent)
    }
  }, [])
  useOnStageProgress(writePercent)
  return (
    <Text
      ref={counterRef}
      type="code"
      size="sm"
      color="secondary"
      aria-hidden="true"
      className="hidden immersive:with-stage:inline"
    >
      {toCounterText(0)}
    </Text>
  )
}
