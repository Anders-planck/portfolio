import { readEntranceTiming } from './read-entrance-timing'
import { type MeasuredWord, toLines } from './to-lines'

export interface LineRevealOptions {
  /** Delay between two lines of the title (the published line delay). */
  lineDelayMs: number
}

/** Mockup values, as for the other entrances: a sliver inside the viewport. */
const ENTRY_OBSERVER_OPTIONS: IntersectionObserverInit = {
  rootMargin: '0px 0px -8% 0px',
  threshold: 0.08,
}

/** The words of a text node with the top of each box, as laid out now. */
function measureWords(textNode: Text): MeasuredWord[] {
  const words: MeasuredWord[] = []
  const range = document.createRange()
  for (const match of textNode.data.matchAll(/\S+/g)) {
    range.setStart(textNode, match.index)
    range.setEnd(textNode, match.index + match[0].length)
    const box = range.getClientRects()[0] ?? range.getBoundingClientRect()
    words.push({ text: match[0], top: box.top })
  }
  return words
}

/** One clipped line whose text can rise from below its own box. */
function toLineElement(text: string): { line: HTMLElement; text: HTMLElement } {
  const line = document.createElement('span')
  line.style.display = 'block'
  line.style.overflow = 'hidden'
  const inner = document.createElement('span')
  inner.style.display = 'block'
  inner.textContent = text
  line.append(inner)
  return { line, text: inner }
}

function playLines(
  heading: HTMLElement,
  lines: readonly HTMLElement[],
  lineDelayMs: number,
): void {
  const { durationMs, easing } = readEntranceTiming(heading)
  lines.forEach((line, index) => {
    line.style.removeProperty('opacity')
    line.animate(
      [
        { opacity: 0, transform: 'translateY(100%)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: durationMs,
        easing,
        delay: index * lineDelayMs,
        fill: 'backwards',
      },
    )
  })
}

/**
 * Makes a heading's lines rise one after another, each `lineDelayMs` after
 * the one before (the published line delay), when it comes into view. The
 * heading's own text node is put back by the cleanup, so React keeps owning
 * it. Only a heading made of one piece of text is split; anything else is
 * left alone. Returns the cleanup.
 */
export function revealLines(
  heading: HTMLElement,
  { lineDelayMs }: LineRevealOptions,
): () => void {
  const [textNode] = heading.childNodes
  if (heading.childNodes.length !== 1 || !(textNode instanceof Text)) {
    return () => undefined
  }
  const pieces = toLines(measureWords(textNode)).map(toLineElement)
  if (pieces.length === 0) {
    return () => undefined
  }
  const texts = pieces.map((piece) => piece.text)
  const isBelowViewport =
    heading.getBoundingClientRect().top >= window.innerHeight
  heading.replaceChildren(...pieces.map((piece) => piece.line))
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect()
      playLines(heading, texts, lineDelayMs)
    }
  }, ENTRY_OBSERVER_OPTIONS)
  if (isBelowViewport) {
    texts.forEach((text) => {
      text.style.opacity = '0'
    })
    observer.observe(heading)
  } else {
    playLines(heading, texts, lineDelayMs)
  }
  return () => {
    observer.disconnect()
    texts.forEach((text) => {
      text.getAnimations().forEach((animation) => {
        animation.cancel()
      })
    })
    heading.replaceChildren(textNode)
  }
}
