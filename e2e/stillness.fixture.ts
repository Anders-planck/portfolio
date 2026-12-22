import { expect, type Page } from '@playwright/test'

/**
 * Waits for the entrances to end: a half-faded line fails contrast checks,
 * and the mockup's delays put the last ones over half a second after a load.
 */
export async function waitForEntrances(page: Page) {
  await page.waitForFunction(
    () =>
      !document
        .getAnimations()
        // An endless drift (the 404 pieces) is not an entrance: it never ends.
        .some(
          (animation) =>
            animation.playState === 'running' &&
            animation.effect?.getTiming().iterations !== Infinity,
        ),
  )
}

/** Waits until the Block, the dial and their transitions have stopped. */
export async function waitForStillness(page: Page) {
  await waitForEntrances(page)
  let previous = ''
  await expect
    .poll(async () => {
      const current = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            '[aria-label="Capitolo"], [aria-label="Blocco"] *',
          ),
        )
          .map((element) => JSON.stringify(element.getBoundingClientRect()))
          .join(),
      )
      const isStill = current === previous
      previous = current
      return isStill
    })
    .toBe(true)
}
