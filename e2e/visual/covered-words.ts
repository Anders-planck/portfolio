import type { Page } from '@playwright/test'

/**
 * What the portraits cover: each visible line of text, each button or link
 * box and each white card on screen (not transparent, not the portrait's
 * own) whose box meets a portrait's box.
 */
export function readCoveredWords(page: Page) {
  return page.evaluate(() => {
    const isShown = (element: Element) =>
      element.closest('[data-ritratto]') === null &&
      element.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      })
    const portraits = [...document.querySelectorAll('[data-ritratto]')].filter(
      (portrait) =>
        portrait.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        }),
    )
    const readLines = () => {
      const lines: { name: string; box: DOMRect }[] = []
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      )
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement
        const text = node.textContent?.trim() ?? ''
        if (text !== '' && parent !== null && isShown(parent)) {
          const range = document.createRange()
          range.selectNodeContents(node)
          for (const box of range.getClientRects()) {
            lines.push({ name: text.slice(0, 40), box })
          }
        }
      }
      return lines
    }
    const readControls = () =>
      [...document.querySelectorAll('a, button, [role="button"]')]
        .filter(isShown)
        .map((control) => ({
          name: `control ${control.textContent.trim().slice(0, 30)}`,
          box: control.getBoundingClientRect(),
        }))
    // A card the portrait stands in (a project's main figure) is its edge.
    const readCards = () => {
      const probe = document.createElement('div')
      probe.style.background = 'var(--color-background-surface)'
      document.body.append(probe)
      const surface = getComputedStyle(probe).backgroundColor
      probe.remove()
      return [...document.querySelectorAll('section[id] *')]
        .filter(
          (card) =>
            getComputedStyle(card).backgroundColor === surface &&
            isShown(card) &&
            !portraits.some((portrait) => card.contains(portrait)),
        )
        .map((card) => ({ name: 'card', box: card.getBoundingClientRect() }))
    }
    const meets = (line: DOMRect) =>
      line.width > 0 &&
      portraits.some((portrait) => {
        const box = portrait.getBoundingClientRect()
        return (
          line.left < box.right &&
          box.left < line.right &&
          line.top < box.bottom &&
          box.top < line.bottom
        )
      })
    return [...readLines(), ...readControls(), ...readCards()]
      .filter(({ box }) => meets(box))
      .map(({ name }) => name)
  })
}
