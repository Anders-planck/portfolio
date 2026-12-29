import { useNavigate } from '@tanstack/react-router'
import { useCallback, useEffect, useRef } from 'react'

import { useMotionSettings } from '../../features/motion/use-motion-settings'
import { toAdjacentChapterIndex } from './to-adjacent-chapter-index'

/** Whether the page is scrolled as far down as it goes. */
function isScrolledToEnd() {
  const { scrollingElement } = document
  return (
    scrollingElement !== null &&
    window.scrollY + window.innerHeight >= scrollingElement.scrollHeight - 1
  )
}

/**
 * Scrolls again (`scrollToChapter`) each time the page changes height, until
 * `signal` aborts or the reader scrolls. The target is read where the chapter
 * is now: a page that changes height before the scroll ends (a shorter window
 * shortens the Stage) would leave it on the old point, maybe in another
 * chapter. Once the reader scrolls, the page is theirs: the watch ends even
 * where no scrollend comes (a browser without it, a request already on its
 * chapter).
 */
function followPageHeight(scrollToChapter: () => void, signal: AbortSignal) {
  let pageHeight = document.documentElement.scrollHeight
  const pageResizeObserver = new ResizeObserver(() => {
    const { scrollHeight } = document.documentElement
    if (scrollHeight !== pageHeight) {
      pageHeight = scrollHeight
      scrollToChapter()
    }
  })
  pageResizeObserver.observe(document.body)
  const stop = () => {
    pageResizeObserver.disconnect()
  }
  signal.addEventListener('abort', stop)
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    window.addEventListener(type, stop, { once: true, passive: true, signal })
  }
}

/**
 * Going to a chapter from the chapter index or the ‹ › navigation: scrolls
 * to where `readChapterScrollTop` says it is read (the middle of the chapter,
 * in the immersive layout), else its section to the top (smoothly unless motion is reduced, resolution 9)
 * and puts its anchor in the address, replacing the entry, so the link can
 * be shared and Back still leaves the page.
 *
 * ‹ › step from the chapter last asked for until the active chapter has
 * caught up with it, so two quick clicks go two chapters even when the
 * scroll has ended before the active chapter is updated (the active chapter
 * follows an observer, a beat behind the scroll). The request is dropped
 * when the active chapter changes after the scroll ended, or at once if the
 * scroll ended at the foot of the page (a last chapter too short to reach
 * the top never becomes active on its own).
 */
export function useChapterNavigation(
  chapterIds: readonly string[],
  activeChapterIndex: number,
  readChapterScrollTop?: (chapterIndex: number) => number | undefined,
) {
  const navigate = useNavigate()
  const { mode } = useMotionSettings()
  const requestedChapterIndexRef = useRef<number>(undefined)
  const hasScrollEndedRef = useRef(false)
  // Ends what watches the scroll of the request under way: its scrollend
  // listener and its watch of the page height.
  const requestScrollWatchRef = useRef<AbortController>(undefined)

  useEffect(
    () => () => {
      requestScrollWatchRef.current?.abort()
    },
    [],
  )

  useEffect(() => {
    if (
      requestedChapterIndexRef.current === activeChapterIndex ||
      hasScrollEndedRef.current
    ) {
      requestedChapterIndexRef.current = undefined
    }
  }, [activeChapterIndex])

  const goToChapter = useCallback(
    (chapterIndex: number) => {
      const chapterId = chapterIds[chapterIndex]
      if (chapterId === undefined) {
        return
      }
      requestedChapterIndexRef.current = chapterIndex
      hasScrollEndedRef.current = false
      requestScrollWatchRef.current?.abort()
      const scrollWatch = new AbortController()
      requestScrollWatchRef.current = scrollWatch
      window.addEventListener(
        'scrollend',
        () => {
          hasScrollEndedRef.current = true
          if (isScrolledToEnd()) {
            requestedChapterIndexRef.current = undefined
          }
          scrollWatch.abort()
        },
        { once: true, signal: scrollWatch.signal },
      )
      const behavior = mode === 'reduced' ? 'instant' : 'smooth'
      const scrollToChapter = () => {
        const top = readChapterScrollTop?.(chapterIndex)
        if (top === undefined) {
          document
            .getElementById(chapterId)
            ?.scrollIntoView({ behavior, block: 'start' })
        } else {
          window.scrollTo({ top, behavior })
        }
      }
      scrollToChapter()
      followPageHeight(scrollToChapter, scrollWatch.signal)
      void navigate({
        to: '.',
        hash: chapterId,
        replace: true,
        resetScroll: false,
        hashScrollIntoView: false,
      })
    },
    [chapterIds, navigate, mode, readChapterScrollTop],
  )

  /** Goes `step` chapters on (or back); returns where to, if anywhere. */
  const goToAdjacentChapter = useCallback(
    (step: number): number | undefined => {
      const chapterIndex = toAdjacentChapterIndex({
        requestedChapterIndex: requestedChapterIndexRef.current,
        activeChapterIndex,
        chapterCount: chapterIds.length,
        step,
      })
      if (chapterIndex === undefined) {
        return undefined
      }
      goToChapter(chapterIndex)
      return chapterIndex
    },
    [chapterIds, activeChapterIndex, goToChapter],
  )

  return { goToChapter, goToAdjacentChapter }
}
