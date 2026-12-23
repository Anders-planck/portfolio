import type { Page } from '@playwright/test'

/**
 * A board's panel grows with its fields, ours scrolls inside the window. Both
 * are shot in a window tall enough that neither has to: the window changes,
 * the board does not.
 */
export async function toFitHeight(page: Page): Promise<number> {
  const size = page.viewportSize() ?? { width: 0, height: 0 }
  let height = size.height
  for (let pass = 0; pass < 6; pass += 1) {
    const hidden = await page.evaluate(async () => {
      await new Promise((done) => requestAnimationFrame(() => done(undefined)))
      await new Promise((done) => requestAnimationFrame(() => done(undefined)))
      const panels = document.querySelectorAll(
        'aside, aside *, dialog, dialog *',
      )
      return Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        ...[...panels].map((element) =>
          /auto|scroll/.test(getComputedStyle(element).overflowY)
            ? element.scrollHeight - element.clientHeight
            : 0,
        ),
      )
    })
    if (hidden <= 0) {
      break
    }
    height += hidden
    await page.setViewportSize({ width: size.width, height })
  }
  return height
}
