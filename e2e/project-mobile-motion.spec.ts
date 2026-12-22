import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { removeUnwritten, rewriteMockupSource } from './project-mockup.fixture'
import { setTestReadings } from './test-readings'
import { openMovingMockupFrame } from './visual/mockup-motion'
import { PHONE } from './visual/phone-board'

/**
 * What arrives, where down the page, how and how late. Places, not words:
 * the two write the same figures in another order in the document.
 */
const readArrivals = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .flatMap((element) => {
        const style = getComputedStyle(element)
        // Where it is laid out, not where its entrance has moved it to.
        let top = 0
        for (
          let node: Element | null = element;
          node instanceof HTMLElement;
          node = node.offsetParent
        ) {
          top += node.offsetTop + (node === element ? 0 : node.clientTop)
        }
        // Hidden headings are a pixel wide: nobody sees them arrive.
        return style.animationName === 'none' ||
          (element as HTMLElement).offsetWidth <= 1 ||
          !element.checkVisibility()
          ? []
          : [
              `${String(Math.round(top / 8))} · ${style.animationName} ${style.animationDuration} ${style.animationDelay}`,
            ]
      })
      .sort(),
  )

/** How a project page arrives on a phone, against ProgettoMobile. */
test.use({ ...PHONE, contextOptions: { reducedMotion: 'no-preference' } })

test.beforeAll(({ testSignInSecret }) => {
  setTestReadings(testSignInSecret, true)
})

test('every part arrives on a phone as in the mockup, with its delay', async ({
  page,
  context,
}) => {
  await page.goto('/lavori/sdk')
  const mockup = await context.newPage()
  await openMovingMockupFrame(mockup, 'ProgettoMobile', 0, {
    props: { slug: 'sdk' },
    rewrite: rewriteMockupSource,
  })
  await removeUnwritten(mockup)
  // PLAN resolution 11: the theme's line height, on the board's root.
  await mockup.locator('body > div').evaluate((root) => {
    root.style.lineHeight = '1.5'
  })
  // The cover and the kind tag fade as one here, at the same moment.
  await mockup.evaluate(() => {
    const cover = document.querySelector('.fade[aria-hidden="true"]')
    const together = document.createElement('div')
    together.className = 'fade'
    together.style.cssText = 'display: flex; flex-direction: column'
    const parts = [cover, cover?.nextElementSibling]
    cover?.before(together)
    for (const part of parts) {
      part?.classList.remove('fade')
      together.append(part ?? '')
    }
  })
  const expected = await readArrivals(mockup)
  expect(expected.length).toBeGreaterThan(20)
  await expect.poll(() => readArrivals(page)).toEqual(expected)
})
