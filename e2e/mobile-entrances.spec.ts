import { expect, type Page, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { PHONE } from './visual/phone-board'

/** The entrances on a phone, as the mobile boards play them (issue 29). */
test.use({ ...PHONE, contextOptions: { reducedMotion: 'no-preference' } })

test.beforeAll(publishSeedNote)

const readAnimations = (page: Page) =>
  page.evaluate(() =>
    document.getAnimations().map((animation) => ({
      name: (animation as CSSAnimation).animationName,
      delay: animation.effect?.getTiming().delay,
      state: animation.playState,
    })),
  )

test('the Lavori slabs come up together, one 60 ms after the other', async ({
  page,
}) => {
  await page.goto('/lavori')
  const rows = page.getByRole('listitem').filter({ has: page.locator('a') })
  await expect(rows).not.toHaveCount(0)
  const delays = await page
    .getByRole('list')
    .first()
    .evaluate((list) =>
      Array.from(list.children).map(
        (row) =>
          row
            .getAnimations()
            .find(
              (animation) =>
                (animation as CSSAnimation).animationName === 'lift',
            )
            ?.effect?.getTiming().delay,
      ),
    )
  // The board staggers the list up to the eighth row, the rest with it.
  expect(delays).toEqual(delays.map((_, index) => Math.min(index, 7) * 60))
})

for (const path of ['/', '/lavori', '/percorso', '/note']) {
  test(`${path} plays its first screen without JavaScript's help`, async ({
    page,
  }) => {
    // A chunk that never arrives.
    await page.route('**/*.js', (route) => route.abort())
    await page.goto(path)
    await expect
      .poll(async () =>
        (await readAnimations(page)).filter(
          ({ state }) => state !== 'finished',
        ),
      )
      .toEqual([])
  })
}

test('on a phone the heading is up before the scripts arrive', async ({
  page,
}) => {
  const scriptDelayMs = 4000
  await page.route('**/*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, scriptDelayMs))
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  await page.waitForTimeout(scriptDelayMs / 2)
  const lines = await page
    .getByRole('heading', { level: 1 })
    .evaluate((heading) =>
      heading
        .getAnimations({ subtree: true })
        .map(({ playState }) => playState),
    )
  expect(lines).toEqual(['finished', 'finished'])
  // Nor does the largest paint: it happens before they load.
  const paintedAtMs = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          resolve(list.getEntries().at(-1)?.startTime ?? Infinity)
        }).observe({ type: 'largest-contentful-paint', buffered: true })
      }),
  )
  expect(paintedAtMs).toBeLessThan(scriptDelayMs / 2)
})

test('Home reads the opening before the Block, as a phone shows them', async ({
  page,
}) => {
  await page.goto('/')
  const isHeadingFirst = await page.evaluate(() => {
    const heading = document.querySelector('[role="main"] h1')
    const block = document.querySelector('[role="main"] .select-none')
    return (
      heading !== null &&
      block !== null &&
      (heading.compareDocumentPosition(block) &
        Node.DOCUMENT_POSITION_FOLLOWING) !==
        0
    )
  })
  expect(isHeadingFirst).toBe(true)
})

test('a Percorso step brings its year and its dates in at the board times', async ({
  page,
}) => {
  await page.goto('/percorso')
  const step = page.locator('section').nth(1)
  await expect(step).toBeAttached()
  const entrances = await step.evaluate((section) =>
    section
      .getAnimations({ subtree: true })
      .map(
        (animation) =>
          `${(animation as CSSAnimation).animationName} ${String(animation.effect?.getTiming().delay)}`,
      ),
  )
  // Dates fade at 200 ms; the year and the first line rise at once.
  expect(entrances.slice(0, 3)).toEqual(['fade 200', 'rise 0', 'rise 70'])
})

test('the method box of a note lifts in when it comes into view', async ({
  page,
}) => {
  await page.goto('/note/review-agenti')
  const box = page.locator('[id^="il-metodo"]')
  await expect(box).toHaveCSS('opacity', '0')
  // Retried: a scroll before hydration is undone by it.
  await expect(async () => {
    await box.scrollIntoViewIfNeeded()
    await expect(box).toHaveCSS('opacity', '1', { timeout: 1000 })
  }).toPass()
})
