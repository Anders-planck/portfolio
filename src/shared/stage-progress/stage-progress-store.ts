import { useEffect } from 'react'

/**
 * How far through an immersive Stage the reader is, in whole percents, or
 * `undefined` while no Stage moves (linear layout, other pages). The Stage
 * writes it; the header's counter and the Stage's progress bar read it and
 * write it to their elements themselves, so scrolling renders nothing
 * (UI-05).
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

/**
 * Calls `onPercent` with the percent now and at every change, without
 * rendering: for writing it to an element. While no Stage moves it is 0, so
 * the next page's Stage never starts from this one's figure.
 */
export function useOnStageProgress(onPercent: (next: number) => void): void {
  useEffect(() => {
    const report = () => {
      onPercent(percent ?? 0)
    }
    report()
    return subscribe(report)
  }, [onPercent])
}
