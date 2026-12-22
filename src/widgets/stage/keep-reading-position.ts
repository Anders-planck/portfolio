import { type RefObject, useEffect } from 'react'

import { IMMERSIVE_MEDIA_QUERY } from './immersive-media-query'
import {
  type ReadingPosition,
  toReadingPosition,
  toScrollYAtReadingPosition,
} from './to-reading-position'

/** Just under the viewport's top: a chapter landed on exactly counts. */
const IMMERSIVE_LINE_PX = 1

/**
 * Keeps the reader on the same point of the same chapter when the layout
 * switches between linear and immersive (a resize across 1024px, a change of
 * pointer or of reduced motion): every chapter changes height, so the old
 * scroll would land elsewhere. The reading line is the viewport's top in the
 * immersive layout (where the Stage makes a chapter active) and its middle in
 * the linear one. Remembers the reading position after each
 * scroll (once per frame) and restores it when the media query flips. A
 * restore's own scroll is not remembered: a short page can clamp it, and the
 * reader has not moved. The
 * address hash plays no part, so a stale `#chapter` is never re-jumped to.
 * Returns the cleanup.
 */
export function keepReadingPosition(chapters: HTMLElement): () => void {
  const layoutQuery = window.matchMedia(IMMERSIVE_MEDIA_QUERY)
  let pendingFrameId = 0
  let position: ReadingPosition | undefined
  let restoredScrollY: number | undefined

  // The Stage's scene sits among them.
  const readSections = () =>
    Array.from(chapters.children).filter(({ tagName }) => tagName === 'SECTION')
  const readLinePx = () =>
    layoutQuery.matches ? IMMERSIVE_LINE_PX : window.innerHeight / 2
  const rememberPosition = () => {
    pendingFrameId = 0
    if (window.scrollY === restoredScrollY) {
      return
    }
    restoredScrollY = undefined
    position = toReadingPosition(
      readSections().map((section) => {
        const { top, height } = section.getBoundingClientRect()
        return { topPx: top, heightPx: height }
      }),
      readLinePx(),
    )
  }
  const scheduleRemember = () => {
    if (pendingFrameId === 0) {
      pendingFrameId = requestAnimationFrame(rememberPosition)
    }
  }
  const restorePosition = () => {
    const section = position && readSections()[position.chapterIndex]
    if (position === undefined || section === undefined) {
      return
    }
    const { top, height } = section.getBoundingClientRect()
    window.scrollTo({
      top: toScrollYAtReadingPosition({
        shareWithin: position.shareWithin,
        sectionTopInDocumentPx: top + window.scrollY,
        sectionHeightPx: height,
        linePx: readLinePx(),
      }),
      behavior: 'instant',
    })
    restoredScrollY = window.scrollY
  }

  rememberPosition()
  window.addEventListener('scroll', scheduleRemember, { passive: true })
  layoutQuery.addEventListener('change', restorePosition)
  return () => {
    window.removeEventListener('scroll', scheduleRemember)
    layoutQuery.removeEventListener('change', restorePosition)
    cancelAnimationFrame(pendingFrameId)
  }
}

/** `keepReadingPosition` over the element that holds a Stage's chapters. */
export function useKeptReadingPosition(
  chapters: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    return chapters.current === null
      ? undefined
      : keepReadingPosition(chapters.current)
  }, [chapters])
}
