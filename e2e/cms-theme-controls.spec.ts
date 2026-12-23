import type { Locator, Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { test } from './cms-test'
import { openForBoard } from './visual/cms-board'

/**
 * Values the CMS theme takes from the boards where Astryx has its own: the
 * text on a categorical ground, the native range, the switch and the large
 * size under a finger.
 */

/** A probe inside the theme, styled with its tokens. */
function readProbe(page: Page, css: string) {
  return page.evaluate((style) => {
    const probe = document.createElement('span')
    probe.style.cssText = style
    document.querySelector('[data-astryx-theme="cms"]')?.append(probe)
    const { color, backgroundColor, fontSize } = getComputedStyle(probe)
    probe.remove()
    return { color, backgroundColor, fontSize }
  }, css)
}

/** The WCAG contrast of two `rgb()` colours. */
function toContrast(first: string, second: string): number {
  const toLuminance = (color: string) => {
    const [red = 0, green = 0, blue = 0] = (color.match(/\d+/g) ?? []).map(
      (channel) => {
        const value = Number(channel) / 255
        return value <= 0.04045
          ? value / 12.92
          : ((value + 0.055) / 1.055) ** 2.4
      },
    )
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const [light, dark] = [toLuminance(first), toLuminance(second)].sort(
    (one, other) => other - one,
  ) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

test('the text on a categorical ground is the boards’ and readable', async ({
  ownerPage: page,
}) => {
  await openForBoard(page, 'Stati', '/cms/stati')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  for (const [tone, expected] of [
    ['blue', 'rgb(0, 49, 111)'],
    ['orange', 'rgb(92, 35, 0)'],
    ['yellow', 'rgb(74, 55, 0)'],
    ['teal', 'rgb(8, 57, 67)'],
  ] as const) {
    const { color, backgroundColor } = await readProbe(
      page,
      `color: var(--color-text-${tone}); background-color: var(--color-background-${tone})`,
    )
    expect(color).toBe(expected)
    expect(toContrast(color, backgroundColor)).toBeGreaterThanOrEqual(4.5)
  }
})

for (const board of ['Stati', 'TStati']) {
  test(`the large text is 20px on ${board}`, async ({ ownerPage: page }) => {
    await openForBoard(page, board, '/cms/stati')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const probe = await readProbe(page, 'font-size: var(--font-size-xl)')
    expect(probe.fontSize).toBe('20px')
  })

  test(`a switch that is on keeps inside its track on ${board}`, async ({
    ownerPage: page,
  }) => {
    await openForBoard(page, board, '/cms/parti')
    // The first switch of the parts page is the one that is on.
    const track = page.locator('.astryx-switch').first()
    await expect(track).toBeVisible()
    // Both boxes of one frame: the page above may still be settling.
    const [outer, thumb] = await track.evaluate((node) => [
      node.getBoundingClientRect().toJSON() as DOMRect,
      (node.querySelector('.astryx-switch-thumb') ?? node)
        .getBoundingClientRect()
        .toJSON() as DOMRect,
    ])

    expect(outer.x + outer.width - (thumb.x + thumb.width)).toBeCloseTo(3, 0)
    expect(thumb.y - outer.y).toBeCloseTo(3, 0)
  })
}

async function toBox(element: Locator) {
  const box = await element.boundingBox()
  if (box === null) {
    throw new Error('The part is not on screen')
  }
  return box
}

async function openSlider(page: Page, board: string) {
  await openForBoard(page, board, '/cms/animazioni')
  const slider = page.getByRole('slider', { name: 'Tempo' })
  await slider.scrollIntoViewIfNeeded()
  const control = page.locator('.astryx-slider-control').filter({ has: slider })
  return {
    slider,
    field: await toBox(page.locator('.astryx-slider').filter({ has: slider })),
    control: await toBox(control),
    track: await toBox(control.locator('.astryx-slider-track')),
    thumb: await toBox(slider),
  }
}

test('a slider is the boards’ range for a mouse and the keyboard', async ({
  ownerPage: page,
}) => {
  const { slider, field, control, track, thumb } = await openSlider(
    page,
    'Animazioni',
  )

  // As `input[type=range]`: the disc, drawn 2px inside the 20px part, stops at
  // the field's edges, and so does the track but for a pixel.
  expect(control.x).toBe(field.x - 2)
  expect(control.width).toBe(field.width + 4)
  expect(track.width).toBe(field.width - 2)
  expect(thumb.width).toBe(20)
  expect(control.height).toBe(16)

  const before = Number(await slider.getAttribute('aria-valuenow'))
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(async () => Number(await slider.getAttribute('aria-valuenow')))
    .toBeGreaterThan(before)
  await expect(slider).toHaveCSS('outline-width', '2px')
  await expect(slider).toHaveCSS('outline-style', 'solid')
  await expect(slider).toHaveCSS('outline-offset', '0px')

  await page.mouse.click(
    control.x + control.width * 0.1,
    control.y + control.height / 2,
  )
  await expect
    .poll(async () => Number(await slider.getAttribute('aria-valuenow')))
    .toBeLessThan(before)

  // No screen disables a slider today: the theme's rule is read off the part.
  const toPaint = () =>
    slider.evaluate((node) => getComputedStyle(node).backgroundImage)
  const enabled = await toPaint()
  await slider.evaluate((node) => {
    node.setAttribute('data-disabled', 'disabled')
  })
  expect(await toPaint()).not.toBe(enabled)
})

test('a finger has 44px of slider and the same drawing', async ({
  ownerPage: page,
}) => {
  const { slider, control, track } = await openSlider(page, 'TAnimazioni')

  expect(control.height).toBe(44)
  expect(track.y + track.height / 2).toBeCloseTo(
    control.y + control.height / 2,
    0,
  )
  const before = Number(await slider.getAttribute('aria-valuenow'))
  // 4px inside the top of the 44px, well above the drawing.
  await page.mouse.click(control.x + control.width * 0.1, control.y + 4)
  await expect
    .poll(async () => Number(await slider.getAttribute('aria-valuenow')))
    .toBeLessThan(before)
})
