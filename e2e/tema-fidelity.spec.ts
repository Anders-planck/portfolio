import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { expectToOverlayMockup, VIEWPORT } from './visual/page-fidelity'
import type { MaskedArea } from './visual/pixel-diff'

/**
 * Tema e tipografia against cms-tema.dc.html, rendered in the same run and
 * compared pixel by pixel on the seeded content. The shell (sidebar, top bar)
 * is a later ticket's: the mockup loses its top bar and takes the live
 * sidebar's width, and both sidebars are masked. What else is written into
 * the mockup before comparing is listed in `writeTemaDifferences`.
 */

/** Tall enough for the whole screen in one frame. */
const WHOLE = { width: VIEWPORT.width, height: 1500 }
const SCROLLED_PX = 200

/**
 * How far the native controls of the mockup are from the screen's, inside
 * their own boxes only; everything else keeps the public pages' margin.
 * On macOS, where the design is judged, only the ranges differ (antialiasing,
 * 0.00016). Chromium on Linux also draws a select's text and arrow its own way
 * (measured 0.00182), so there the selects' boxes join them.
 */
const IS_LINUX = process.platform === 'linux'
const NATIVE_CONTROLS = IS_LINUX
  ? '.astryx-slider, .astryx-selector'
  : '.astryx-slider'
const NATIVE_MARGIN = IS_LINUX ? 0.002 : 0.000_16

/** The seeded projects, in the order and colours the screen must list them. */
const SEEDED_PROJECTS = [
  ['Madisoft', 'surface'],
  ['SDK e-receipts', 'blue'],
  ['Expo Mutual TLS', 'accent'],
  ['Ordini da QR per una pizzeria', 'orange'],
  ['LECO', 'yellow'],
  ['Parseur', 'teal'],
  ['Wortschatz', 'purple'],
  ['Bussola', 'gray'],
  ['Comanda', 'surface'],
]

async function openTema(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size)
  await page.goto('/cms/tema')
  await expect(page.getByRole('row')).toHaveCount(SEEDED_PROJECTS.length + 1)
  await expect(
    page.getByRole('heading', { name: 'Forma e modalità' }),
  ).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

/** What the owner's data puts on the screen, read from the screen. */
function readLiveData(page: Page) {
  return page.evaluate(() => {
    const textOf = (element: Element | null | undefined) =>
      element?.textContent.trim() ?? ''
    const badge = document.querySelector('tbody .astryx-token')
    const content = document.querySelector('.astryx-layout-content')
    return {
      navWidth: content?.getBoundingClientRect().left ?? 0,
      saveStatus: textOf(
        document.querySelector('span.astryx-text[role="status"]'),
      ),
      badgeColor: badge === null ? '' : getComputedStyle(badge).color,
      rows: [...document.querySelectorAll('tbody tr')].map((row) => [
        textOf(row.querySelector('td')),
        textOf(row.querySelector('[role="combobox"]')),
      ]),
    }
  })
}

type LiveData = Awaited<ReturnType<typeof readLiveData>>

/**
 * The differences between the mockup and the screen, written into the mockup:
 * - shell: no top bar, the sidebar as wide as the live one;
 * - resolution 14: the autosave indicator where "Salva in bozza" stands;
 * - resolution 20: no "Codice generato" card;
 * - data: the stored projects' titles, tokens and swatches;
 * - WCAG AA: the badge text of the screen (the mockup's #2f7d33 on #bce0bb is
 *   3.5:1); the contrast of the one used is asserted below.
 */
function writeTemaDifferences(data: LiveData, scrollTop: number) {
  return async (mockup: Page) => {
    await mockup.addStyleTag({
      content: `.top{display:none}.side{flex:0 0 ${String(data.navWidth)}px}`,
    })
    const written = await mockup.evaluate(
      ({ saveStatus, rows, badgeColor }) => {
        const save = [...document.querySelectorAll('.head a')].filter(
          (link) => link.textContent === 'Salva in bozza',
        )
        const indicator = document.createElement('span')
        indicator.textContent = saveStatus
        indicator.setAttribute(
          'style',
          'display:inline-flex;align-items:center;font-weight:500',
        )
        save[0]?.replaceWith(indicator)
        const code = [...document.querySelectorAll('.card')].filter(
          (card) => card.querySelector('h2')?.textContent === 'Codice generato',
        )
        code[0]?.remove()
        const lines = [...document.querySelectorAll('.tbl tbody tr')]
        lines.forEach((line, index) => {
          const [title, token] = rows[index] ?? ['', '']
          const name = line.querySelector('b')
          const option = line.querySelector('option')
          const swatch = line.querySelector<HTMLElement>('.sw-c')
          const badge = line.querySelector<HTMLElement>('.badge')
          if (name && option && swatch && badge) {
            name.textContent = title ?? ''
            option.textContent = token ?? ''
            swatch.style.background =
              token === 'accent'
                ? 'var(--color-accent)'
                : `var(--color-background-${token ?? ''})`
            badge.style.color = badgeColor
          }
        })
        return { save: save.length, code: code.length, rows: lines.length }
      },
      data,
    )
    expect(written).toEqual({ save: 1, code: 1, rows: data.rows.length })
    await mockup.evaluate((top) => {
      window.scrollTo({ top })
    }, scrollTop)
  }
}

/**
 * The shell's sidebar, and "Pubblica", which stands under the last card until
 * the shell has its top bar (mockup "Pubblica · 3"); appearance.spec.ts
 * publishes with it.
 */
async function toMasks(page: Page, navWidth: number): Promise<MaskedArea[]> {
  const height = page.viewportSize()?.height ?? 0
  const publish = await page
    .getByRole('button', { name: 'Pubblica', exact: true })
    .boundingBox()
  const sidebar = { left: 0, top: 0, width: navWidth, height }
  if (publish === null || publish.y >= height) {
    return [sidebar]
  }
  // Whole pixels around the button: a mask edge off the grid lets it through.
  const left = Math.floor(publish.x) - 1
  const top = Math.floor(publish.y) - 1
  const width = Math.ceil(publish.width) + 3
  return [sidebar, { left, top, width, height: Math.ceil(publish.height) + 3 }]
}

/** The box of each native control of the mockup, on whole pixels. */
async function toNativeAreas(page: Page): Promise<MaskedArea[]> {
  const controls = await page.locator(NATIVE_CONTROLS).all()
  return Promise.all(
    controls.map(async (control) => {
      const box = await control.boundingBox()
      if (box === null) {
        throw new Error('a control is not on the page')
      }
      const left = Math.floor(box.x)
      const top = Math.floor(box.y)
      const width = Math.ceil(box.width) + 6
      return { left, top, width, height: Math.ceil(box.height) + 1 }
    }),
  )
}

/** On the project's name: a row's centre is its selector. */
// Playwright names its coordinates with one letter each.
// eslint-disable-next-line id-length
const NAME_CELL = { position: { x: 20, y: 20 } }

const FRAMES = [
  { name: 'tema-whole', size: WHOLE, scrollTop: 0 },
  { name: 'tema-top', size: VIEWPORT, scrollTop: 0 },
  { name: 'tema-scrolled', size: VIEWPORT, scrollTop: SCROLLED_PX },
  { name: 'tema-row-hover', size: WHOLE, scrollTop: 0, hoveredRow: 1 },
]

for (const frame of FRAMES) {
  test(`${frame.name} overlays its mockup`, async ({ ownerPage, browser }) => {
    await openTema(ownerPage, frame.size)
    await ownerPage
      .locator('.astryx-layout-content')
      .first()
      .evaluate((content, top) => {
        content.scrollTop = top
      }, frame.scrollTop)
    const { hoveredRow } = frame
    if (hoveredRow !== undefined) {
      await ownerPage.locator('tbody tr').nth(hoveredRow).hover(NAME_CELL)
    }
    const data = await readLiveData(ownerPage)
    expect(data.rows).toEqual(SEEDED_PROJECTS)

    await expectToOverlayMockup({
      page: ownerPage,
      browser,
      label: frame.name,
      mockup: {
        name: 'cms-tema',
        prepare: async (mockup) => {
          await writeTemaDifferences(data, frame.scrollTop)(mockup)
          if (hoveredRow !== undefined) {
            await mockup
              .locator('.tbl tbody tr')
              .nth(hoveredRow)
              .hover(NAME_CELL)
          }
        },
      },
      masks: await toMasks(ownerPage, data.navWidth),
      rasterized: {
        areas: await toNativeAreas(ownerPage),
        margin: NATIVE_MARGIN,
      },
    })
  })
}

/** A CSS colour as the browser resolves it on the page. */
function toResolvedColor(page: Page, color: string) {
  return page
    .locator('.astryx-layout-content')
    .first()
    .evaluate((host, value) => {
      const probe = host.appendChild(document.createElement('span'))
      probe.style.color = value
      const resolved = getComputedStyle(probe).color
      probe.remove()
      return resolved
    }, color)
}

/** WCAG relative luminance of an opaque `rgb()` colour. */
function toLuminance(color: string) {
  const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? [])
    .map(Number)
    .map((channel) => channel / 255)
    .map((value) =>
      value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
    )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

test('the small marks have the mockup’s values', async ({ ownerPage }) => {
  await openTema(ownerPage, WHOLE)

  // Each project's swatch carries its own token's colour.
  for (const [index, [, token]] of SEEDED_PROJECTS.entries()) {
    const name =
      token === 'accent'
        ? '--color-accent'
        : `--color-background-${token ?? ''}`
    await expect(
      ownerPage.locator('tbody tr').nth(index).locator('.rounded-full').first(),
    ).toHaveCSS(
      'background-color',
      await toResolvedColor(ownerPage, `var(${name})`),
    )
  }

  const badge = await ownerPage
    .locator('tbody .astryx-token')
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element)
      return [style.color, style.backgroundColor]
    })
  const [ink = 0, fill = 0] = badge.map(toLuminance)
  expect(
    (Math.max(ink, fill) + 0.05) / (Math.min(ink, fill) + 0.05),
  ).toBeGreaterThanOrEqual(4.5)

  const track = ownerPage.locator('.astryx-slider-track').first()
  await expect(track).toHaveCSS('height', '8px')
  await expect(track).toHaveCSS('background-color', 'rgb(239, 239, 239)')
  await expect(track).toHaveCSS('border-top-color', 'rgb(178, 178, 178)')
  const selector = ownerPage.locator('.astryx-selector').first()
  await expect(selector).toHaveCSS('height', '36px')
  await expect(selector).toHaveCSS('border-top-left-radius', '12px')
  await expect(selector).toHaveCSS('padding-left', '16px')
  await expect(selector).toHaveCSS('font-size', '14px')
  const arrow = selector.locator('.astryx-selector-indicator-icon')
  await expect(arrow).toHaveCSS('width', '10px')
  await expect(arrow).toHaveCSS('height', '7px')
  await expect(
    ownerPage.locator('.astryx-segmented-control-item').first(),
  ).toHaveCSS('height', '26px')

  // The largest step at the stored 16px and 1.25: 16 × 1.25⁶, rounded as the token is.
  const largest = ownerPage.getByText('Titoli dei capitoli')
  await expect(largest).toHaveCSS('font-size', '61.04px')
  await expect(largest).toHaveCSS('font-weight', '800')
})

test('the keyboard reaches the sliders and the menu opens on screen', async ({
  ownerPage,
}) => {
  await openTema(ownerPage, VIEWPORT)
  const base = ownerPage.getByRole('slider', { name: 'Base' })
  await base.focus()
  await ownerPage.keyboard.press('Shift+Tab')
  await ownerPage.keyboard.press('Tab')
  await expect(base).toBeFocused()
  await expect(base).not.toHaveCSS('outline-style', 'none')

  await ownerPage.getByRole('combobox', { name: 'Titoli e testo' }).click()
  const menu = ownerPage.getByRole('listbox')
  await expect(menu).toBeVisible()
  await expect(menu).toBeInViewport({ ratio: 1 })
})

for (const width of [880, 960]) {
  test(`nothing overlaps or is cut at ${String(width)}px`, async ({
    ownerPage,
  }) => {
    await openTema(ownerPage, { width, height: WHOLE.height })

    // The mockup stacks its columns at 900px and under.
    const titles = ownerPage.getByRole('heading', { level: 2 })
    const lefts = await titles.evaluateAll(
      (all) =>
        new Set(
          all.map((heading) =>
            Math.round(heading.getBoundingClientRect().left),
          ),
        ).size,
    )
    expect(lefts).toBe(width > 900 ? 2 : 1)

    const problems = await ownerPage.evaluate(() => {
      const found: string[] = []
      const content = document.querySelector('.astryx-layout-content')
      if (content && content.scrollWidth > content.clientWidth) {
        found.push('the page scrolls sideways')
      }
      const labels = document.querySelectorAll(
        '.astryx-segmented-control-item span',
      )
      for (const label of labels) {
        if (label.scrollWidth > label.clientWidth) {
          found.push(`cut: ${label.textContent}`)
        }
      }
      const controls = [
        ...document.querySelectorAll(
          '.astryx-slider, .astryx-segmented-control, .astryx-selector:not(td *)',
        ),
      ].map((control) => control.getBoundingClientRect())
      for (const [index, one] of controls.entries()) {
        for (const other of controls.slice(index + 1)) {
          if (
            one.left < other.right &&
            other.left < one.right &&
            one.top < other.bottom &&
            other.top < one.bottom
          ) {
            found.push('two controls overlap')
          }
        }
      }
      return found
    })
    expect(problems).toEqual([])
  })
}
