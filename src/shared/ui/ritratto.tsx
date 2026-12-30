import { useEffect, useRef, useState } from 'react'

/** The gestures the portrait makes, one strip each (`ritratto.css`). */
export type RitrattoGesture =
  | 'ciao'
  | 'posta'
  | 'legge'
  | 'numeri'
  | 'errore'
  | '404'
  | 'lavora'
  | 'indica'
  | 'scrive'
  | 'mappa'
  | 'attesa'
  | 'lingua'
  | 'rete'
  | 'ferma'
  | 'sveglio'

/**
 * Each gesture's pose width over its height, and the share of the pose
 * hidden under the edge it stands on (the sweater is cut there).
 */
const GESTURE_SIZES: Record<RitrattoGesture, readonly [number, number]> = {
  ciao: [0.9906, 0.025],
  posta: [0.9734, 0.025],
  legge: [0.9594, 0.025],
  numeri: [1.0328, 0.025],
  errore: [0.8984, 0.025],
  '404': [0.9344, 0.025],
  lavora: [0.9594, 0.02],
  indica: [1.0672, 0.06],
  scrive: [0.9375, 0.05],
  mappa: [0.9234, 0.08],
  attesa: [0.9375, 0.025],
  lingua: [1.0297, 0.025],
  rete: [0.8109, 0.13],
  ferma: [0.7562, 0.025],
  sveglio: [0.7562, 0.025],
}

/**
 * The character, rising from the edge it stands on. Decorative: the CSS
 * plays its gesture once and leaves it on the last pose (only the wait,
 * `attesa`, loops). The first screen plays without script; a portrait out of
 * view goes back to its start and plays when it enters. A new gesture is a
 * new portrait (key it by gesture).
 */
export function Ritratto({
  gesture,
  heightRem,
  isMirrored = false,
}: {
  gesture: RitrattoGesture
  /** The visible height, in rem, from the edge up. */
  heightRem: number
  /** Facing left instead of right. */
  isMirrored?: boolean
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [isWaiting, setIsWaiting] = useState(false)
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const isInView = entries.some((entry) => entry.isIntersecting)
        setIsWaiting(!isInView)
        if (isInView) {
          observer.disconnect()
        }
      },
      { threshold: 0.01 },
    )
    observer.observe(frame)
    return () => {
      observer.disconnect()
    }
  }, [])
  const [ratio, hidden] = GESTURE_SIZES[gesture]
  const widthRem = (heightRem / (1 - hidden)) * ratio
  // A page may give it less room (`--ritratto-room`): it shrinks to fit.
  const height = `min(${String(heightRem)}rem, var(--ritratto-room, ${String(heightRem)}rem))`
  return (
    <div
      ref={frameRef}
      aria-hidden
      data-ritratto={gesture}
      className={`pointer-events-none overflow-hidden ${isMirrored ? '-scale-x-100' : ''}`}
      style={{
        width: `calc(${height} * ${String(widthRem / heightRem)})`,
        height,
      }}
    >
      <div
        className={`ritratto ritratto-${gesture}${isWaiting ? ' ritratto-waiting' : ''}`}
        style={{ height: `${String(100 / (1 - hidden))}%` }}
      />
    </div>
  )
}
