import { type RefObject, useEffect } from 'react'

/** Under this height the portrait is not drawn. */
const MIN_HEIGHT_REM = 6
/** The air kept between the words and the portrait's head. */
const GAP_REM = 1.5

const isShown = (element: Element) =>
  element.closest('[data-ritratto]') === null &&
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true })

/** Each visible line of text on the page. */
function readLineBoxes() {
  const lines: DOMRect[] = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement
    if (parent !== null && node.textContent?.trim() !== '' && isShown(parent)) {
      const range = document.createRange()
      range.selectNodeContents(node)
      lines.push(...range.getClientRects())
    }
  }
  return lines
}

/** The chapters' white cards, but one the portrait stands in. */
function readCardBoxes() {
  const probe = document.createElement('div')
  probe.style.background = 'var(--color-background-surface)'
  document.body.append(probe)
  const surface = getComputedStyle(probe).backgroundColor
  probe.remove()
  return [...document.querySelectorAll('section[id] *')]
    .filter(
      (card) =>
        getComputedStyle(card).backgroundColor === surface &&
        card.querySelector('[data-ritratto]') === null &&
        isShown(card),
    )
    .map((card) => card.getBoundingClientRect())
}

/**
 * The lowest edge of what the portrait must not cover (visible words,
 * buttons and links, white cards) among what meets `[left, right]`.
 */
function readContentBottom(left: number, right: number) {
  const controls = [...document.querySelectorAll('a, button, [role="button"]')]
    .filter(isShown)
    .map((control) => control.getBoundingClientRect())
  return [...readLineBoxes(), ...controls, ...readCardBoxes()]
    .filter((box) => box.width > 0 && box.left < right && left < box.right)
    .reduce((bottom, box) => Math.max(bottom, box.bottom), 0)
}

/**
 * Fits the portrait in `slotRef` under what stands above it: its height is
 * the board's, or the room between the lowest word, button or card above it
 * and the window's bottom, less 1.5rem; under 6rem it is not drawn. Read
 * again when the chapter, the window, the words, their motion or the
 * scroll change.
 */
export function usePortraitRoom(
  slotRef: RefObject<HTMLElement | null>,
  chapterIndex: number,
) {
  useEffect(() => {
    const slot = slotRef.current
    if (slot === null) {
      return
    }
    let frame = 0
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const portrait = slot.querySelector<HTMLElement>('[data-ritratto]')
        if (portrait === null) {
          return
        }
        const remPx = parseFloat(
          getComputedStyle(document.documentElement).fontSize,
        )
        const { left } = portrait.getBoundingClientRect()
        const boardWidthPx = Number(portrait.dataset.widthRem) * remPx
        const roomRem =
          (window.innerHeight - readContentBottom(left, left + boardWidthPx)) /
            remPx -
          GAP_REM
        slot.style.setProperty('--ritratto-room', `${String(roomRem)}rem`)
        // Hidden, not removed: its place is still read the next time.
        slot.style.visibility = roomRem < MIN_HEIGHT_REM ? 'hidden' : ''
      })
    }
    measure()
    const resizes = new ResizeObserver(measure)
    for (const column of document.querySelectorAll('section[id] > * > *')) {
      resizes.observe(column)
    }
    window.addEventListener('resize', measure)
    // The Block turns with the scroll: its words are read where it stops.
    window.addEventListener('scrollend', measure)
    document.addEventListener('animationend', measure)
    document.addEventListener('transitionend', measure)
    // Not every DOM loads fonts (tests run without them).
    if ('fonts' in document) {
      void document.fonts.ready.then(measure)
    }
    return () => {
      cancelAnimationFrame(frame)
      resizes.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scrollend', measure)
      document.removeEventListener('animationend', measure)
      document.removeEventListener('transitionend', measure)
    }
  }, [slotRef, chapterIndex])
}
