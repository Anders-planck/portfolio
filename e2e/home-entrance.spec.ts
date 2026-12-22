import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { scrollToProgress } from './visual/home-frame'

/**
 * The entrances wait as the mockup's do (`.d1`, `.d2`, `.fade`, `.up`): the
 * delay is the animation's, not a transition's.
 */
test.use({ viewport: { width: 1440, height: 900 } })

const readAnimationDelays = (page: Page, selector: string) =>
  page
    .locator(`section[data-active="true"] ${selector}`)
    .evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).animationDelay),
    )

test('heading lines, fading text and list entries are staggered', async ({
  page,
}) => {
  await page.goto('/')
  await expect(findBlock(page)).toBeVisible()
  await scrollToProgress(page, 0.61)
  await expect(page.locator('section#ai[data-active="true"]')).toBeAttached()

  expect(await readAnimationDelays(page, 'h2 .line-clip > span')).toEqual([
    '0s',
    '0.07s',
  ])
  expect(await readAnimationDelays(page, 'p.my-4')).toEqual(['0.22s'])
  expect(await readAnimationDelays(page, 'ol > li')).toEqual([
    '0.18s',
    '0.27s',
    '0.36s',
    '0.45s',
    '0.54s',
  ])

  await scrollToProgress(page, 0.77)
  await expect(
    page.locator('section#percorso[data-active="true"]'),
  ).toBeAttached()
  expect((await readAnimationDelays(page, 'ol > li')).slice(0, 4)).toEqual([
    '0.18s',
    '0.29s',
    '0.4s',
    '0.51s',
  ])
})
