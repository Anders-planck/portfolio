import { Text } from '@astryxdesign/core/Text'
import { useCallback, useRef } from 'react'

import {
  useIsStageMoving,
  useOnStageProgress,
} from '../../shared/stage-progress/stage-progress-store'

/** The digits of the counter: "007", and where it ends: "/ 100" (not prose). */
const COUNTER_END = ' / 100'
const COUNTER_DIGITS = 3

/**
 * The counter at the end of the header while an immersive Stage moves
 * (mockup Home): how far through it the reader is, "007 / 100". Nothing
 * elsewhere. Written to the element as the reader scrolls, not rendered.
 * Decorative: the chapter index says where the reader is.
 */
export function HeaderProgress() {
  const isMoving = useIsStageMoving()
  return isMoving ? <Counter /> : null
}

function Counter() {
  const counterRef = useRef<HTMLSpanElement>(null)
  const writePercent = useCallback((percent: number) => {
    if (counterRef.current !== null) {
      counterRef.current.textContent = `${String(percent).padStart(COUNTER_DIGITS, '0')}${COUNTER_END}`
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
      className="hidden immersive:inline"
    >
      {null}
    </Text>
  )
}
