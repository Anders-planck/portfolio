import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { expectToOverlayMockup, VIEWPORT } from './visual/page-fidelity'
import type { MaskedArea } from './visual/pixel-diff'

/**
 * Animazioni e cursore against cms-animazioni.dc.html, rendered in the same
 * run and compared pixel by pixel. The shell (sidebar, top bar) is a later
 * ticket's: the mockup loses its top bar and takes the live sidebar's width,
 * and both sidebars are masked. What else is written into the mockup before
 * comparing is listed in `writeDifferences`.
 */

/** Tall enough for the whole screen in one frame. */
const WHOLE = { width: VIEWPORT.width, height: 1500 }
/** Short of the mockup's own end (its page is 1086px tall). */
const SCROLLED_PX = 150

/**
 * How far one native range of the mockup is from the screen's: the
 * antialiasing of its thumb and track ends, about 60 pixels, as on Tema, whose
 * frame margin (0.00016) is the public pages' plus about this for each of its
 * three. This screen has ten, so its margin is counted per range on top of the
 * public pages'; outside their boxes only the public pages' margin holds. On
 * Linux the margin is Tema's.
 */
const NOISE_MARGIN = 0.000_08
const PIXELS_PER_RANGE = 65
const LINUX_NATIVE_MARGIN = 0.002

/**
 * The stored tilt the screen must show: the public mockups' 0° and 6°, where
 * the CMS mockup draws 6° and 8°.
 */
const STORED_TILT = [
  { label: 'Inclinazione schede · X', degrees: 0 },
  { label: 'Inclinazione schede · Y', degrees: 6 },
]

async function openAnimazioni(
  page: Page,
  size: { width: number; height: number },
) {
  await page.setViewportSize(size)
  await page.goto('/cms/animazioni')
  await expect(
    page.getByRole('heading', { name: 'Accessibilità' }),
  ).toBeVisible()
  for (const { label, degrees } of STORED_TILT) {
    await expect(page.getByRole('slider', { name: label })).toHaveAttribute(
      'aria-valuenow',
      String(degrees),
    )
  }
  await page.evaluate(() => document.fonts.ready)
}

/** What the screen shows that the mockup cannot know. */
function readLiveData(page: Page) {
  return page.evaluate(() => ({
    navWidth:
      document.querySelector('.astryx-layout-content')?.getBoundingClientRect()
        .left ?? 0,
    saveStatus:
      document
        .querySelector('span.astryx-text[role="status"]')
        ?.textContent.trim() ?? '',
  }))
}

/**
 * The differences between the mockup and the screen, written into the mockup:
 * - shell: no top bar, the sidebar as wide as the live one;
 * - resolution 14: the autosave indicator where "Salva in bozza" stands;
 * - resolution 18: the accessibility rules are text, not switches;
 * - open with the owner: the public theme's `--duration-slow` is Astryx's
 *   700ms where the mockup writes 975ms; the table shows the real one;
 * - data: the stored card tilt.
 */
function writeDifferences(
  data: Awaited<ReturnType<typeof readLiveData>>,
  scrollTop: number,
) {
  return async (mockup: Page) => {
    await mockup.addStyleTag({
      content: `.top{display:none}.side{flex:0 0 ${String(data.navWidth)}px}`,
    })
    const written = await mockup.evaluate(
      ({ saveStatus, tilts }) => {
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
        const rules = [...document.querySelectorAll('.card')].filter(
          (card) => card.querySelector('h2')?.textContent === 'Accessibilità',
        )
        const toggles = rules[0]?.querySelectorAll('input') ?? []
        for (const toggle of toggles) {
          toggle.remove()
        }
        let ranges = 0
        for (const field of document.querySelectorAll('label.range')) {
          const name = field.querySelector('.row span')?.textContent
          const tilt = tilts.find(({ label }) => label === name)
          const value = field.querySelector('.mono')
          const input = field.querySelector('input')
          if (tilt && value && input) {
            value.textContent = `${String(tilt.degrees)}°`
            input.value = String(tilt.degrees)
            ranges += 1
          }
        }
        const slow = [...document.querySelectorAll('td .mono')].filter(
          (value) => value.textContent === '975ms',
        )
        for (const value of slow) {
          value.textContent = '700ms'
        }
        return {
          save: save.length,
          toggles: toggles.length,
          ranges,
          slow: slow.length,
        }
      },
      { saveStatus: data.saveStatus, tilts: STORED_TILT },
    )
    expect(written).toEqual({ save: 1, toggles: 2, ranges: 2, slow: 1 })
    await mockup.evaluate((top) => {
      window.scrollTo({ top })
    }, scrollTop)
  }
}

/**
 * The shell's sidebar, and "Pubblica", which stands under the last card until
 * the shell has its top bar (mockup "Pubblica · 3").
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

/** The margin of a frame holding these ranges. */
function toNativeMargin(
  areas: MaskedArea[],
  size: { width: number; height: number },
) {
  if (process.platform === 'linux') {
    return LINUX_NATIVE_MARGIN
  }
  const shown = areas.filter((area) => area.top < size.height)
  return (
    NOISE_MARGIN +
    (shown.length * PIXELS_PER_RANGE) / (size.width * size.height)
  )
}

/** The box of each range, on whole pixels. */
async function toNativeAreas(page: Page): Promise<MaskedArea[]> {
  const controls = await page.locator('.astryx-slider').all()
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

const FRAMES = [
  { name: 'animazioni-whole', size: WHOLE, scrollTop: 0 },
  { name: 'animazioni-top', size: VIEWPORT, scrollTop: 0 },
  { name: 'animazioni-scrolled', size: VIEWPORT, scrollTop: SCROLLED_PX },
  { name: 'animazioni-row-hover', size: WHOLE, scrollTop: 0, hoveredRow: 1 },
]

for (const frame of FRAMES) {
  test(`${frame.name} overlays its mockup`, async ({ ownerPage, browser }) => {
    await openAnimazioni(ownerPage, frame.size)
    await ownerPage
      .locator('.astryx-layout-content')
      .first()
      .evaluate((content, top) => {
        content.scrollTop = top
      }, frame.scrollTop)
    const { hoveredRow } = frame
    if (hoveredRow !== undefined) {
      await ownerPage.locator('tbody tr').nth(hoveredRow).hover()
    }
    const data = await readLiveData(ownerPage)
    const areas = await toNativeAreas(ownerPage)

    await expectToOverlayMockup({
      page: ownerPage,
      browser,
      label: frame.name,
      mockup: {
        name: 'cms-animazioni',
        prepare: async (mockup) => {
          await writeDifferences(data, frame.scrollTop)(mockup)
          if (hoveredRow !== undefined) {
            await mockup.locator('.tbl tbody tr').nth(hoveredRow).hover()
          }
        },
      },
      masks: await toMasks(ownerPage, data.navWidth),
      rasterized: { areas, margin: toNativeMargin(areas, frame.size) },
    })
  })
}

test('the small marks have the mockup’s values', async ({ ownerPage }) => {
  await openAnimazioni(ownerPage, WHOLE)

  const track = ownerPage.locator('.astryx-slider-track').first()
  await expect(track).toHaveCSS('height', '8px')
  await expect(
    ownerPage.locator('.astryx-segmented-control-item').first(),
  ).toHaveCSS('height', '26px')
  await expect(ownerPage.locator('.astryx-segmented-control')).toHaveCSS(
    'height',
    '30px',
  )
  const toggle = ownerPage.locator('.astryx-switch').first()
  await expect(toggle).toHaveCSS('width', '36px')
  await expect(toggle).toHaveCSS('height', '20px')
  await expect(ownerPage.locator('.astryx-switch-field').last()).toHaveCSS(
    'min-height',
    '36px',
  )
  const word = ownerPage.getByRole('textbox', {
    name: 'Etichetta · Righe delle note',
  })
  await expect(word).toHaveValue('Leggi')
  await expect(word.locator('..')).toHaveCSS('height', '36px')
  await expect(word.locator('..')).toHaveCSS('border-top-left-radius', '12px')
  await expect(ownerPage.getByText('92px')).toHaveCSS('font-family', /Figtree/)
})

test('the keyboard reaches the sliders and the words, with a focus ring', async ({
  ownerPage,
}) => {
  await openAnimazioni(ownerPage, VIEWPORT)
  const tempo = ownerPage.getByRole('slider', { name: 'Tempo' })
  await tempo.focus()
  await ownerPage.keyboard.press('Shift+Tab')
  await ownerPage.keyboard.press('Tab')
  await expect(tempo).toBeFocused()
  await expect(tempo).not.toHaveCSS('outline-style', 'none')

  const word = ownerPage.getByRole('textbox', {
    name: 'Etichetta · Blocco 3D',
  })
  await word.focus()
  await ownerPage.keyboard.press('Shift+Tab')
  await ownerPage.keyboard.press('Tab')
  await expect(word).toBeFocused()
  await expect(word.locator('..')).not.toHaveCSS('box-shadow', 'none')
})

/** What runs past its box: the page, a label, a table. */
function findCut(page: Page) {
  return page.evaluate(() => {
    const content = document.querySelector('.astryx-layout-content')
    const cut = [
      ...document.querySelectorAll(
        '.astryx-segmented-control-item span, td span',
      ),
    ]
      .filter(
        (label) =>
          label.clientWidth > 0 && label.scrollWidth > label.clientWidth,
      )
      .map((label) => `cut: ${label.textContent}`)
    for (const table of document.querySelectorAll('table')) {
      // A wide table scrolls in its own box, as in the mockup.
      const card = table.closest('.astryx-card')?.getBoundingClientRect()
      const box = table.parentElement?.getBoundingClientRect()
      if (card && box && box.right > card.right) {
        cut.push('a table leaves its card')
      }
    }
    if (content && content.scrollWidth > content.clientWidth) {
      cut.push('the page scrolls sideways')
    }
    return cut
  })
}

/** Sliders' names and values that run into the next slider's. */
function findRunOver(page: Page) {
  return page.locator('.astryx-slider').evaluateAll((sliders) =>
    sliders
      .map((slider) => slider.closest('.astryx-vstack.astryx-stack'))
      .filter((field) => field && field.scrollWidth > field.clientWidth)
      .map((field) => field?.textContent),
  )
}

/** How many pairs of controls share some area. */
function countOverlaps(page: Page) {
  return page
    .locator(
      '.astryx-slider, .astryx-segmented-control, .astryx-switch, table input',
    )
    .evaluateAll((controls) => {
      const boxes = controls.map((control) => control.getBoundingClientRect())
      return boxes.flatMap((one, index) =>
        boxes
          .slice(index + 1)
          .filter(
            (other) =>
              one.left < other.right &&
              other.left < one.right &&
              one.top < other.bottom &&
              other.top < one.bottom,
          ),
      ).length
    })
}

for (const width of [880, 960]) {
  test(`nothing overlaps or is cut at ${String(width)}px`, async ({
    ownerPage,
  }) => {
    await openAnimazioni(ownerPage, { width, height: WHOLE.height })

    // The mockup stacks its columns at 900px and under.
    const lefts = await ownerPage
      .getByRole('heading', { level: 2 })
      .evaluateAll(
        (all) =>
          new Set(
            all.map((heading) =>
              Math.round(heading.getBoundingClientRect().left),
            ),
          ).size,
      )
    expect(lefts).toBe(width > 900 ? 2 : 1)
    expect(await findCut(ownerPage)).toEqual([])
    expect(await countOverlaps(ownerPage)).toBe(0)
    expect(await findRunOver(ownerPage)).toEqual([])
  })
}
