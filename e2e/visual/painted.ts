import type { Page } from '@playwright/test'

/**
 * Everything a frame paints under the header, outside the 3D Block (its faces
 * are compared one by one): each filled or edged box and each line of text,
 * with the computed values a screenshot can miss (a radius, a small mark, a
 * weight). One string per thing, so two pages compare as two lists.
 */
export function readPainted(page: Page) {
  return page.evaluate(() => {
    const HEADER_HEIGHT = 88
    const transparent = 'rgba(0, 0, 0, 0)'
    const found = new Set<string>()
    const isIn3d = (element: Element) => {
      for (let node = element.parentElement; node; node = node.parentElement) {
        if (getComputedStyle(node).transformStyle === 'preserve-3d') {
          return true
        }
      }
      return false
    }
    const isCompared = (element: Element) => {
      const box = element.getBoundingClientRect()
      return (
        box.width >= 2 &&
        box.height >= 2 &&
        box.top >= HEADER_HEIGHT &&
        box.top < window.innerHeight &&
        element.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        }) &&
        !isIn3d(element) &&
        element.closest('[data-added]') === null
      )
    }
    const elements = [...document.querySelectorAll('body *')]
    for (const element of elements.filter(isCompared)) {
      const box = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      const toPaint = () => {
        const radius = Math.min(
          parseFloat(style.borderTopLeftRadius),
          box.width / 2,
          box.height / 2,
        )
        const edge = hasEdge
          ? `${style.borderTopWidth} ${style.borderTopColor}`
          : 'none'
        return `fill ${style.backgroundColor} radius ${String(Math.round(radius))} edge ${edge} shadow ${style.boxShadow}`
      }
      const place = [box.left, box.top, box.width, box.height].map(Math.round)
      const hasEdge = parseFloat(style.borderTopWidth) > 0
      const isWholeFrame = box.width >= window.innerWidth
      if (!isWholeFrame && (style.backgroundColor !== transparent || hasEdge)) {
        found.add(`box ${place.join(',')} ${toPaint()}`)
      }
      const text = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent ?? '')
        .join('')
        .trim()
      if (text !== '' && box.width > 2) {
        const range = document.createRange()
        range.selectNodeContents(element)
        const glyphs = range.getBoundingClientRect()
        found.add(
          `text "${text}" at ${String(Math.round(glyphs.left))},${String(Math.round(glyphs.top))} ${style.fontSize} ${style.fontWeight} ${style.letterSpacing} ${style.color} ${style.fontFamily.split(',')[0] ?? ''}`,
        )
      }
    }
    return [...found].sort()
  })
}
