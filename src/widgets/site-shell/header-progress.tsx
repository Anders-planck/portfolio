import { Text } from '@astryxdesign/core/Text'
import { useCallback, useRef } from 'react'

import {
  STAGE_COUNTER_ATTRIBUTE,
  STAGE_COUNTER_DIGITS,
} from '../../shared/stage-progress/stage-counter'
import { useOnStageProgress } from '../../shared/stage-progress/stage-progress-store'

/** Where the counter ends: "/ 100" (not prose). */
const COUNTER_END = ' / 100'

/**
 * The counter's mark; its digits may be written before React hydrates it.
 * Spread, as `Text` passes the warning's switch on but does not type it.
 */
const COUNTER_MARK = {
  [STAGE_COUNTER_ATTRIBUTE]: '',
  suppressHydrationWarning: true,
}

function toCounterText(percent: number): string {
  return `${String(percent).padStart(STAGE_COUNTER_DIGITS, '0')}${COUNTER_END}`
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
      {...COUNTER_MARK}
      className="hidden immersive:with-stage:inline"
    >
      {toCounterText(0)}
    </Text>
  )
}
