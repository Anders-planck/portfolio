import { expect, type Page, test } from '@playwright/test'

import { waitForEntrances } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'

/** Low windows, where a portrait at its board height would cover the text. */
const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 640 },
  { width: 1440, height: 780 },
] as const
const LOCALE_PREFIXES = ['', '/en', '/fr', '/de'] as const
const PATHS = ['/', '/percorso', '/lavori/sdk'] as const

/**
 * What the portraits cover: each visible line of text, each button or link
 * box and each white card on screen (not transparent, not the portrait's
 * own) whose box meets a portrait's box.
 */
function readCoveredWords(page: Page) {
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

for (const viewport of VIEWPORTS) {
  for (const path of PATHS) {
    test(`at ${String(viewport.width)}×${String(viewport.height)} the portrait of ${path} covers no words, in every language and chapter`, async ({
      page,
    }) => {
      test.slow()
      await page.setViewportSize(viewport)
      for (const prefix of LOCALE_PREFIXES) {
        await page.goto(path === '/' && prefix !== '' ? prefix : prefix + path)
        await expect(page.locator('section[data-active="true"]')).toBeAttached()
        const sections = page.locator('section[id]')
        const count = await sections.count()
        for (let index = 0; index < count; index += 1) {
          await scrollToProgress(page, (index + 0.5) / count)
          await expect(sections.nth(index)).toHaveAttribute(
            'data-active',
            'true',
          )
          await waitForEntrances(page)
          await expect
            .poll(() => readCoveredWords(page), {
              message: `${prefix + path} chapter ${String(index)}`,
            })
            .toEqual([])
        }
      }
    })
  }
}

for (const viewport of VIEWPORTS) {
  test(`at ${String(viewport.width)}×${String(viewport.height)} the portraits of Lavori and Note cover no words, in every language`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    for (const prefix of LOCALE_PREFIXES) {
      for (const path of ['/lavori', '/note']) {
        await page.goto(prefix + path)
        await expect(page.locator('[data-ritratto]')).toBeVisible()
        await waitForEntrances(page)
        await expect
          .poll(() => readCoveredWords(page), { message: prefix + path })
          .toEqual([])
      }
    }
  })
}
