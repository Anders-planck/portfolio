import { expect, test } from '@playwright/test'

/**
 * From 1024px up the linear layout is not the phones' one: the mobile boards
 * do not reach a desktop with reduced motion or a wide tablet (issue 29).
 */
const VIEWS = [
  {
    name: 'a desktop with reduced motion',
    use: { viewport: { width: 1440, height: 900 } },
  },
  {
    name: 'a wide tablet',
    use: {
      viewport: { width: 1180, height: 820 },
      hasTouch: true,
      isMobile: true,
    },
  },
]

for (const { name, use } of VIEWS) {
  test.describe(name, () => {
    test.use({ ...use, contextOptions: { reducedMotion: 'reduce' } })

    test('Home keeps the Block above the opening', async ({ page }) => {
      await page.goto('/')
      const block = await page
        .locator('[role="main"] .select-none')
        .boundingBox()
      const heading = await page
        .getByRole('heading', { level: 1 })
        .boundingBox()
      expect(block?.y).toBeLessThan(heading?.y ?? 0)
    })

    test('Percorso keeps the Block, grey years and no line', async ({
      page,
    }) => {
      await page.goto('/percorso')
      await expect(page.locator('[role="main"] .select-none')).toBeVisible()
      const step = page.locator('section').nth(1)
      await expect(step).toHaveCSS('border-left-width', '0px')
      await expect(step).toHaveCSS('padding-left', '0px')
      const secondary = await page
        .getByRole('heading', { level: 1 })
        .locator('xpath=ancestor::section//p')
        .first()
        .evaluate((lead) => getComputedStyle(lead).color)
      await expect(step.locator('[data-decoration="year"] > *')).toHaveCSS(
        'color',
        secondary,
      )
    })
  })
}
