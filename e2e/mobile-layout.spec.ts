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

// One page load per test: seven in one went past its time under load.
for (const path of PATHS) {
  for (const width of WIDTHS) {
    test(`${path} never scrolls sideways at ${String(width)}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.goto(path)
      expect(await readOverflowPx(page)).toBe(0)
    })
  }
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
  await contacts.scrollIntoViewIfNeeded()
  await expect(contacts).toHaveAttribute('data-revealed', 'true')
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

// Three codes side by side: each touch area is its own code's, never a neighbour's.
for (const prefix of ['', '/en', '/fr', '/de']) {
  test(`${prefix || '/it'} note's other languages each take their own touch`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${prefix}/note/review-agenti`)
    await waitForEntrances(page)
    const codes = page.locator('article a[href*="/note/review-agenti"]', {
      hasText: /^[A-Z]{2}$/,
    })
    await expect(codes).toHaveCount(3)
    const touches = await codes.evaluateAll((links) =>
      links.map((link) => {
        const text = document.createRange()
        text.selectNodeContents(link)
        const glyphs = text.getBoundingClientRect()
        const area = link.getBoundingClientRect()
        const middle = glyphs.top + glyphs.height / 2
        return {
          code: link.textContent,
          hits: [
            glyphs.left + 1,
            glyphs.left + glyphs.width / 2,
            glyphs.right - 1,
          ]
            .map((left) =>
              document.elementFromPoint(left, middle)?.closest('a'),
            )
            .map((hit) => hit === link),
          height: area.height,
          width: area.width,
        }
      }),
    )
    for (const touch of touches) {
      expect.soft(touch.hits, touch.code).toEqual([true, true, true])
      expect.soft(touch.height, touch.code).toBeGreaterThanOrEqual(44)
      expect.soft(touch.width, touch.code).toBeGreaterThanOrEqual(32)
    }
  })
}
