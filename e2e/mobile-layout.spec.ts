import { expect, type Page, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { waitForEntrances } from './stillness.fixture'
import { openFromHeader, PHONE } from './visual/phone-board'

/**
 * What the mobile boards do not draw but phones must keep (issue 29): no
 * sideways scroll, targets a finger can hit, entrances that start in view.
 */
test.use({ ...PHONE, contextOptions: { reducedMotion: 'no-preference' } })

test.beforeAll(publishSeedNote)

const PATHS = [
  '/',
  '/lavori',
  '/lavori/leco',
  '/percorso',
  '/note',
  '/note/review-agenti',
  '/niente',
]
const WIDTHS = [1023, 768, 640, 480, 390, 360, 320]
/** The shortest control a finger hits without missing (mobile boards). */
const TARGET_PX = 44

const readOverflowPx = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )

for (const path of PATHS) {
  test(`${path} never scrolls sideways on a phone`, async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 844 })
      await page.goto(path)
      expect(await readOverflowPx(page), `at ${String(width)}px`).toBe(0)
    }
  })
}

// The project page is being redesigned: only its shared parts are checked.
for (const path of PATHS.filter((entry) => entry !== '/lavori/leco')) {
  test(`${path} has controls a finger can hit`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('contentinfo')).toBeVisible()
    const small = await page
      .locator('a[href], button, [role="radio"]')
      .evaluateAll(
        (controls, target) =>
          controls
            // A link inside a sentence takes the sentence's line.
            .filter((control) => getComputedStyle(control).display !== 'inline')
            .map((control) => ({
              name: control.textContent || control.getAttribute('aria-label'),
              height: control.getBoundingClientRect().height,
              width: control.getBoundingClientRect().width,
            }))
            // Zero or one pixel: hidden, or for screen readers only.
            .filter(({ width, height }) => width > 1 && height < target),
        TARGET_PX,
      )
    expect(small).toEqual([])
  })
}

test('the open menus have rows a finger can hit, inside a narrow screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const name of ['Apri il menu', 'Lingua: IT']) {
    await page.goto('/')
    await openFromHeader(page, name)
    await waitForEntrances(page)
    const menu = page.getByRole('menu')
    for (const row of await menu.locator('[role^="menuitem"]').all()) {
      const box = await row.boundingBox()
      expect(box?.height).toBeGreaterThanOrEqual(TARGET_PX)
      expect(box?.x).toBeGreaterThanOrEqual(0)
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320)
    }
  }
})

const readPlayState = (page: Page, text: string) =>
  page
    .getByText(text)
    .first()
    .evaluate((element) => {
      const entrance = element
        .closest('section')
        ?.getAnimations({ subtree: true })
      return entrance?.map((animation) => animation.playState) ?? []
    })

test('on a phone a chapter enters when it comes into view', async ({
  page,
}) => {
  await page.goto('/')
  const contacts = page.locator('section').last()
  await expect(contacts).toHaveAttribute('data-revealed', 'false')
  expect(await readPlayState(page, '05 / Contatti')).toContain('paused')
  // Retried: a scroll before hydration is undone by it.
  await expect(async () => {
    await contacts.scrollIntoViewIfNeeded()
    await expect(contacts).toHaveAttribute('data-revealed', 'true', {
      timeout: 500,
    })
  }).toPass()
  expect(await readPlayState(page, '05 / Contatti')).not.toContain('paused')
})

for (const path of PATHS) {
  test(`${path} is still on a phone with reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(path)
    await expect(page.getByRole('contentinfo')).toBeAttached()
    // Only what changes a value moves. Astryx's SegmentedControl keeps a
    // constant opacity animation (0 to 0) on its ::after once it hydrates:
    // counting it made the result depend on when hydration ran.
    const movingCount = await page.evaluate(
      () =>
        document.getAnimations().filter((animation) => {
          const keyframes =
            animation.effect instanceof KeyframeEffect
              ? animation.effect.getKeyframes()
              : []
          const properties = new Set(
            keyframes.flatMap((keyframe) => Object.keys(keyframe)),
          )
          return [...properties]
            .filter(
              (property) =>
                !['offset', 'computedOffset', 'easing', 'composite'].includes(
                  property,
                ),
            )
            .some(
              (property) =>
                new Set(keyframes.map((keyframe) => String(keyframe[property])))
                  .size > 1,
            )
        }).length,
    )
    expect(movingCount).toBe(0)
  })
}
