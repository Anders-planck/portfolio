import { useEffect, useSyncExternalStore } from 'react'

/**
 * How far through an immersive Stage the reader is, in whole percents, or
 * `undefined` while no Stage moves (linear layout, other pages). The Stage
 * writes it; the header's counter and the Stage's progress bar read it and
 * write it to their elements themselves, so scrolling renders nothing
 * (UI-05): React only hears that a Stage starts or stops moving.
 */
let percent: number | undefined
const listeners = new Set<() => void>()

export function reportStageProgress(next: number | undefined) {
  if (next === percent) {
    return
  }
  percent = next
  listeners.forEach((listener) => {
    listener()
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function readIsMoving() {
  return percent !== undefined
}

function readServerIsMoving() {
  return false
}

/** Whether a Stage moves. Changes when it starts or stops, not as it scrolls. */
export function useIsStageMoving(): boolean {
  return useSyncExternalStore(subscribe, readIsMoving, readServerIsMoving)
}

/**
 * Calls `onPercent` with the percent now and at every change, without
 * rendering: for writing it to an element.
 */
export function useOnStageProgress(onPercent: (next: number) => void): void {
  useEffect(() => {
    const report = () => {
      if (percent !== undefined) {
        onPercent(percent)
      }
    }
    report()
    return subscribe(report)
  }, [onPercent])
}
