import { expect, type Page } from '@playwright/test'

/**
 * Entrances and fades run for a moment after a page opens; axe must not read
 * a text half way between invisible and visible, so specs that run it wait
 * until nothing is animating.
 */
export async function waitForFadesToEnd(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) => animation.playState === 'running').length,
      ),
    )
    .toBe(0)
}
