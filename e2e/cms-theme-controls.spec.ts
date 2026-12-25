/* eslint-disable id-length -- A screenshot's clip and a pixel are x and y. */
import type { Locator, Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { test } from './cms-test'
import { openForBoard } from './visual/cms-board'
import { stubConvexQueries } from './visual/convex-stub'

/**
 * Opens a CMS screen at a board's size, its menu counts fixed as the boards
 * draw them, once the shell shows them. Read live, they follow what tests on
 * other workers save or publish, and the drafts notice that comes and goes
 * with them moves the whole screen (48px) between a mark's box and its
 * screenshot.
 */
async function openStill(page: Page, board: string, path: string) {
  await stubConvexQueries(page, {
    'overview:getMenuCounts': {
      projectCount: 10,
      noteCount: 5,
      pendingCount: 4,
    },
  })
  await openForBoard(page, board, path)
  // The counts come after the page: the notice they bring is in place first.
  await page.getByText('4 modifiche in bozza.').waitFor()
}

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
  await openStill(page, 'Stati', '/cms/stati')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  for (const [tone, expected] of [
    ['blue', 'rgb(0, 49, 111)'],
    ['orange', 'rgb(92, 35, 0)'],
    ['yellow', 'rgb(74, 55, 0)'],
    ['teal', 'rgb(8, 57, 67)'],
    ['purple', 'rgb(77, 11, 92)'],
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
    await openStill(page, board, '/cms/stati')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const probe = await readProbe(page, 'font-size: var(--font-size-xl)')
    expect(probe.fontSize).toBe('20px')
  })

  test(`a switch that is on keeps inside its track on ${board}`, async ({
    ownerPage: page,
  }) => {
    await openStill(page, board, '/cms/parti')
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
  await openStill(page, board, '/cms/animazioni')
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

/** The colour of each `[x, y]` of an 18px mark, as `[red, green, blue]`. */
async function readPixels(
  page: Page,
  mark: Locator,
  points: readonly (readonly [number, number])[],
) {
  await mark.scrollIntoViewIfNeeded()
  const box = await mark.boundingBox()
  // Whole pixels: a mark between two would widen its own screenshot.
  const shot = await page.screenshot({
    animations: 'disabled',
    clip: {
      x: Math.round(box?.x ?? 0),
      y: Math.round(box?.y ?? 0),
      width: 18,
      height: 18,
    },
  })
  const pixels = await page.evaluate(
    async ({ source, at }) => {
      const image = new Image()
      image.src = source
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')
      context?.drawImage(image, 0, 0)
      return at.map(([x, y]) => [
        ...(context?.getImageData(x, y, 1, 1).data.slice(0, 3) ?? []),
      ])
    },
    { source: `data:image/png;base64,${shot.toString('base64')}`, at: points },
  )
  return { size: [box?.width, box?.height], colors: pixels }
}

/** The middle of each side, at a depth into the mark. */
const toSides = (depth: number) =>
  [
    [depth, 9],
    [17 - depth, 9],
    [9, depth],
    [9, 17 - depth],
  ] as const

/** Border, what is just inside it and the ground (beside the tick, or the dot). */
const BOX_POINTS = [
  ...toSides(0),
  ...toSides(1),
  [4, 4],
  [13, 13],
  // The bend of the tick.
  [7, 12],
] as const
const RADIO_POINTS = [
  ...toSides(0),
  ...toSides(1),
  ...toSides(2),
  [9, 9],
  [6, 9],
] as const

for (const [type, points] of [
  ['checkbox', BOX_POINTS],
  ['radio', RADIO_POINTS],
] as const) {
  test(`the ${type} is the browser’s own in every state`, async ({
    ownerPage: page,
  }) => {
    await openStill(page, 'Stati', '/cms/parti')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const names =
      type === 'checkbox'
        ? [
            'Includi Expo Mutual TLS',
            'Casella accesa',
            'Casella spenta',
            'Casella spenta e accesa',
          ]
        : [
            'Scelta fatta: Seconda',
            'Scelta fatta: Prima',
            'Scelta spenta: Seconda',
            'Scelta spenta: Prima',
          ]

    for (const name of names) {
      const input = page.getByRole(type, { name, exact: true })
      const state = await input.evaluate((node: HTMLInputElement) => ({
        checked: node.checked,
        disabled: node.disabled || node.ariaDisabled === 'true',
      }))
      const themed = page
        .locator(
          type === 'checkbox'
            ? '.astryx-checkbox-input'
            : '.astryx-radio-list-item',
        )
        .filter({ has: input })
        .locator(`.astryx-${type}-indicator`)
      // The browser's own, on the same ground in the same run.
      await themed.evaluate(
        (node, own) => {
          const native = document.createElement('input')
          Object.assign(native, own, { id: 'native-mark', name: 'native-mark' })
          native.style.cssText =
            'accent-color:#1b1b1b;width:18px;height:18px;margin:0;position:fixed;left:2px;top:2px;z-index:999'
          const ground = document.createElement('span')
          ground.style.cssText = `position:fixed;left:0;top:0;width:22px;height:22px;z-index:998;background:var(--color-background-surface)`
          ground.id = 'native-ground'
          node.closest('[data-astryx-theme]')?.append(ground, native)
        },
        { type, ...state },
      )
      const own = await readPixels(page, page.locator('#native-mark'), points)
      await page.evaluate(() => {
        document.querySelector('#native-mark')?.remove()
        document.querySelector('#native-ground')?.remove()
      })
      const drawn = await readPixels(page, themed, points)

      expect.soft(drawn.size, `${name}: size`).toEqual(own.size)
      for (const [index, color] of own.colors.entries()) {
        const off = color.map((channel, part) =>
          Math.abs(channel - (drawn.colors[index]?.[part] ?? 0)),
        )
        expect
          .soft(
            Math.max(...off),
            `${name} at ${String(points[index])}: ${String(drawn.colors[index])} for ${String(color)}`,
          )
          .toBeLessThanOrEqual(24)
      }
    }
  })
}

// A field that starts filled would pass: a touch screen's date field keeps
// what it was given, so only one that starts empty shows the change.
test('a date chosen by touch is no longer grey', async ({
  ownerPage: page,
}) => {
  await openStill(page, 'TStati', '/cms/parti')
  await page.getByRole('button', { name: /^Numeri/ }).click()
  await page.getByRole('radiogroup', { name: 'Fonte principale' }).waitFor()
  const { color: text } = await readProbe(
    page,
    'color: var(--color-text-primary)',
  )

  for (const [part, chosen] of [
    ['date-input', '2026-12-22'],
    ['date-time-input-date-segment', '2026-12-22'],
    ['date-time-input-time-segment', '14:32'],
  ] as const) {
    const field = page.locator(`.astryx-${part}`).first()
    const input = field.locator('input')
    const drawn = field.locator('span[aria-hidden]').last()
    await expect(drawn, part).toHaveCSS('color', 'rgb(117, 117, 117)')

    await input.fill(chosen)
    await input.blur()
    await expect(drawn, part).toHaveCSS('color', text)

    await input.fill('')
    await input.blur()
    await expect(drawn, part).toHaveCSS('color', 'rgb(117, 117, 117)')
  }
})

test('the info pill’s ground is a token, and a utility', async ({
  ownerPage: page,
}) => {
  await openStill(page, 'Stati', '/cms/stati')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const { backgroundColor } = await readProbe(
    page,
    'background-color: var(--color-info-pill)',
  )
  expect(backgroundColor).toBe('rgb(219, 231, 255)')
})

test('the shell above the checks says fixed counts, whatever other tests save', async ({
  ownerPage: page,
}) => {
  await openStill(page, 'Stati', '/cms/parti')

  await expect(page.getByText('4 modifiche in bozza.')).toBeVisible()
})
