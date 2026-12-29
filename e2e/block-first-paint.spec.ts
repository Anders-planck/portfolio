import { expect, type Page, test } from '@playwright/test'

import {
  findChapterIndex,
  findChapterIndexFrame,
} from './immersive-stage.fixture'
import { PROJECTS } from './project-mockup.fixture'

/**
 * The Block is where the drive will put it from the first paint (ADR 0012):
 * the server's HTML and CSS against what the drive writes.
 */

declare global {
  interface Window {
    blockFrames: string[]
    laterObservers: number
    layoutShift: number
  }
}

const PAGES = ['/', '/percorso', '/lavori/sdk']
const SIZES = [
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
]
/** The Block's own element, the one that turns. */
const BLOCK = '[data-block]'
/** The Block that opens into layers (`openable-block.tsx`). */
const OPENABLE_BLOCK = '.group:has([data-block])'
/** Time enough for a painted frame before the scripts arrive. */
const LATE_SCRIPTS_MS = 500
/** Time enough for the page to be painted before its web font arrives. */
const LATE_FONTS_MS = 1000
/**
 * The page is not painted before its scene has arrived, and the font that
 * stands in for Figtree has its widths: at most 0.0002 measured with late
 * fonts. Without it /percorso shifted 0.0014 (macOS) and 0.0260 (Linux).
 */
const MAX_LAYOUT_SHIFT = 0.001
/** Longer than the Block's longest transition. */
const SETTLE_MS = 800
/** The Block once the drive has it: its drag area becomes a group then. */
const DRIVEN = `[role="group"] ${BLOCK}`

/**
 * The drive has the Block. Its wait starts once every preloaded module has
 * arrived: under load their late download alone took the default five
 * seconds (three chapter links at once, 2026-12-25). `load` is too early,
 * since the low-priority module preloads, the drive's own among them, can
 * still be arriving then.
 */
async function waitForDrive(page: Page) {
  await page.waitForFunction(() => {
    const arrived = new Set(
      performance.getEntriesByType('resource').map(({ name }) => name),
    )
    return [
      ...document.querySelectorAll<HTMLLinkElement>(
        'link[rel="modulepreload"]',
      ),
    ].every(({ href }) => arrived.has(href))
  })
  await expect(page.locator(DRIVEN)).toBeAttached()
}

/** Records each frame's Block (its box and its faces') whenever it differs. */
async function recordFrames(page: Page) {
  await page.addInitScript((selector) => {
    window.blockFrames = []
    window.layoutShift = 0
    new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        window.layoutShift += (
          entry as PerformanceEntry & { value: number }
        ).value
      })
    }).observe({ type: 'layout-shift', buffered: true })
    const toBox = (element: Element) => {
      const { left, top, width, height } = element.getBoundingClientRect()
      return [left, top, width, height].map(Math.round).join(',')
    }
    const record = () => {
      const block = document.querySelector(selector)
      // While the HTML is still arriving the Stage is not at its full height.
      if (block !== null && document.readyState !== 'loading') {
        const faces = [...block.children].slice(0, 4)
        const frame = faces
          .map((face) => toBox(face.firstElementChild ?? face))
          .join(' ')
        if (window.blockFrames.at(-1) !== frame) {
          window.blockFrames.push(frame)
        }
      }
      requestAnimationFrame(record)
    }
    requestAnimationFrame(record)
  }, BLOCK)
}

async function delayScripts(page: Page) {
  await page.route(/\.js(\?|$)/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, LATE_SCRIPTS_MS))
    await route.continue()
  })
}

/** The frames a load went through, once the drive has settled. */
async function loadFrames(page: Page, path: string) {
  await recordFrames(page)
  await delayScripts(page)
  await page.goto(path)
  await waitForDrive(page)
  await page.waitForTimeout(SETTLE_MS)
  return page.evaluate(() => window.blockFrames)
}

for (const path of PAGES) {
  for (const size of SIZES) {
    test(`${path} at ${String(size.width)}: the Block never moves while the page loads`, async ({
      page,
    }) => {
      await page.setViewportSize(size)
      await page.route(/\.woff2$/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, LATE_FONTS_MS))
        await route.continue()
      })
      const frames = await loadFrames(page, path)
      await page.evaluate(() => document.fonts.ready)
      expect(frames).toHaveLength(1)
      expect(await page.evaluate(() => window.layoutShift)).toBeLessThan(
        MAX_LAYOUT_SHIFT,
      )
    })
  }
}

/** The Block's box on screen: where it is and how big it is drawn. */
async function readBlockBox(page: Page) {
  const box = await page.locator(BLOCK).boundingBox()
  if (box === null) {
    throw new Error('the Block is not on screen')
  }
  return box
}

function toCentre(box: {
  x: number
  y: number
  width: number
  height: number
}) {
  return { left: box.x + box.width / 2, top: box.y + box.height / 2 }
}

/** The Block before any script, and once the drive has settled. */
async function readBeforeAndDriven(page: Page) {
  const before = await readBlockBox(page)
  await waitForDrive(page)
  await page.waitForTimeout(SETTLE_MS)
  return { before, after: await readBlockBox(page) }
}

/** Loads a chapter link and waits, without the scripts, for the landing. */
async function openChapterLink(
  page: Page,
  path: string,
  size: { width: number; height: number },
) {
  await page.setViewportSize(size)
  await delayScripts(page)
  await page.goto(path, { waitUntil: 'commit' })
  await expect(page.locator('section[data-here]')).toBeAttached()
}

// A chapter link: the browser scrolls to it before any script, and the server
// has the Block's place and size there. `discipline`, `competenze`,
// `architettura` and `prossimo` also move the whole stage, the first on a short
// screen only.
for (const size of [
  { width: 1280, height: 720 },
  // The lowest immersive window (ADR 0008).
  { width: 1024, height: 640 },
]) {
  for (const path of [
    '/#discipline',
    '/#lavori',
    '/#ai',
    '/#contatti',
    '/percorso#madisoft',
    '/percorso#competenze',
    '/lavori/sdk#architettura',
    '/lavori/sdk#limiti',
    '/lavori/sdk#prossimo',
  ]) {
    test(`${path} at ${String(size.width)}: the Block is not shown elsewhere first`, async ({
      page,
    }) => {
      await openChapterLink(page, path, size)
      const { before, after } = await readBeforeAndDriven(page)
      for (const side of ['x', 'y', 'width', 'height'] as const) {
        expect(before[side], side).toBeCloseTo(after[side], -1)
      }
    })
  }
}

// The gallery's slabs, or the opened layers, from the server's page on.
for (const path of [
  '/#lavori',
  // Each seeded project's page opens its Block in "architettura".
  ...PROJECTS.map(({ slug }) => `/lavori/${slug}#architettura`),
]) {
  test(`${path}: the first paint already shows the chapter's arrangement`, async ({
    page,
  }) => {
    await openChapterLink(page, path, { width: 1280, height: 720 })
    const readShown = () =>
      page.locator(BLOCK).evaluate((block) => {
        const faces = block.firstElementChild?.getBoundingClientRect()
        const layers = block.closest('.group')?.lastElementChild
        return [
          Math.round(faces?.x ?? 0),
          layers === undefined || layers === null
            ? ''
            : getComputedStyle(layers).opacity,
        ]
      })
    const before = await readShown()
    await waitForDrive(page)
    await page.waitForTimeout(SETTLE_MS)
    expect(await readShown()).toEqual(before)
  })
}

/** The Stage's links (name and address) and headings, as assistive technology has them. */
async function readStageOutline(page: Page) {
  const stage = page.locator('[data-stage]')
  const links = await stage
    .getByRole('link')
    .evaluateAll((elements) =>
      elements.map(
        (element) =>
          `${element.textContent} ${element.getAttribute('href') ?? ''}`,
      ),
    )
  const headings = await stage.getByRole('heading').allTextContents()
  return { links, headings }
}

/** What the server's page adds for each arrival: a picture only. */
const ARRIVAL_COPIES = {
  '/#lavori': '[data-arriving-slab]',
  '/lavori/sdk#architettura': `${OPENABLE_BLOCK} [data-layer]`,
}

for (const [path, copies] of Object.entries(ARRIVAL_COPIES)) {
  test(`${path}: the arrival adds no link or heading, and the drive none twice`, async ({
    page,
  }) => {
    await openChapterLink(page, path, { width: 1280, height: 720 })
    const before = await page.locator(copies).evaluateAll((elements) =>
      elements.map((element) => ({
        isHidden: element.closest('[aria-hidden="true"]') !== null,
        reachableCount: element.querySelectorAll(
          'a, button, h1, h2, h3, h4, h5, h6, [tabindex]',
        ).length,
      })),
    )
    expect(before.length).toBeGreaterThan(0)
    expect(new Set(before.map((copy) => JSON.stringify(copy)))).toEqual(
      new Set([JSON.stringify({ isHidden: true, reachableCount: 0 })]),
    )
    await waitForDrive(page)
    await page.waitForTimeout(SETTLE_MS)
    const after = await readStageOutline(page)
    expect(new Set(after.links).size).toBe(after.links.length)
    expect(new Set(after.headings).size).toBe(after.headings.length)
  })
}

// Within a chapter the drive has already taken the Block apart: so has the
// first paint.
test('a reload within "discipline": the first paint already shows the faces apart', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  await readChapter(page, 'discipline')
  await delayScripts(page)
  await page.reload({ waitUntil: 'commit' })
  await expect(page.locator('#discipline[data-here]')).toBeAttached()
  const readFaces = () =>
    page
      .locator(BLOCK)
      .evaluate((block) =>
        Array.from(block.children, (face) => getComputedStyle(face).transform),
      )
  const before = await readFaces()
  await waitForDrive(page)
  await page.waitForTimeout(SETTLE_MS)
  expect(await readFaces()).toEqual(before)
})

/** Scrolls to the middle of the chapter `id` once the drive runs. */
async function readChapter(page: Page, id: string) {
  await waitForDrive(page)
  await page.locator(`#${id}`).evaluate((section) => {
    const { top, height } = section.getBoundingClientRect()
    window.scrollTo(0, window.scrollY + top + height / 4)
  })
  await page.waitForTimeout(SETTLE_MS)
}

// Where the scroll is restored but the address names no chapter.
for (const [path, id] of [
  ['/', 'discipline'],
  ['/', 'ai'],
  ['/percorso', 'competenze'],
] as const) {
  test(`${path} reloaded in "${id}": the Block is at that chapter's place`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto(path)
    await readChapter(page, id)
    await delayScripts(page)
    await page.reload({ waitUntil: 'commit' })
    await expect(page.locator('section[data-here]')).toBeAttached()
    const { before, after } = await readBeforeAndDriven(page)
    // The turn differs within a chapter, and the box with it: its middle.
    expect(toCentre(after).left).toBeCloseTo(toCentre(before).left, -1)
    expect(toCentre(after).top).toBeCloseTo(toCentre(before).top, -1)
  })
}

/**
 * Records the Block's middle as each frame is about to be painted. A resize
 * observation runs after the frame's callbacks and its layout, before its
 * paint: a mark resized at every frame calls it once per frame. (A task posted
 * from a frame callback runs after the paint, but it may follow React's commit,
 * which the drive's next frame callback places before that frame is painted.)
 * Observers run in the order they were made, so one made later could still
 * move the Block after the reading: `laterObservers` counts them.
 */
async function recordPainted(page: Page) {
  await page.evaluate((selector) => {
    window.blockFrames = []
    window.laterObservers = 0
    const mark = document.createElement('i')
    mark.style.cssText = 'position:fixed;width:1px;height:1px;visibility:hidden'
    document.documentElement.append(mark)
    new ResizeObserver(() => {
      const box = document.querySelector(selector)?.getBoundingClientRect()
      if (box !== undefined) {
        window.blockFrames.push(
          [box.x + box.width / 2, box.y + box.height / 2]
            .map(Math.round)
            .join(','),
        )
      }
    }).observe(mark)
    const Observer = window.ResizeObserver
    window.ResizeObserver = class extends Observer {
      constructor(callback: ResizeObserverCallback) {
        super(callback)
        window.laterObservers += 1
      }
    }
    const resize = () => {
      mark.style.width = mark.style.width === '1px' ? '2px' : '1px'
      requestAnimationFrame(resize)
    }
    requestAnimationFrame(resize)
  }, BLOCK)
}

/** Paints the Block's first frame 50px to the right, once: the recorder must see it. */
async function misplaceFirstFrame(page: Page) {
  await page.evaluate((selector) => {
    const watch = () => {
      const block = document.querySelector<HTMLElement>(selector)
      if (block === null) {
        requestAnimationFrame(watch)
        return
      }
      block.style.translate = '50px 0'
      requestAnimationFrame(() => {
        block.style.translate = ''
      })
    }
    requestAnimationFrame(watch)
  }, BLOCK)
}

async function leaveHomeFromChapter(page: Page, id: string) {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  await readChapter(page, id)
  const settled = toCentre(await readBlockBox(page))
  await page.getByRole('link', { name: 'Note', exact: true }).first().click()
  await expect(page.locator(BLOCK)).toHaveCount(0)
  return [settled.left, settled.top].map(Math.round).join(',')
}

async function readPaintedAfterBack(page: Page) {
  await page.goBack()
  await waitForDrive(page)
  await page.waitForTimeout(SETTLE_MS)
  return page.evaluate(() => ({
    frames: [...new Set(window.blockFrames)],
    laterObservers: window.laterObservers,
  }))
}

for (const id of ['discipline', 'ai']) {
  test(`Back to Home in "${id}": the first painted frame is in place`, async ({
    page,
  }) => {
    const settled = await leaveHomeFromChapter(page, id)
    await recordPainted(page)

    expect(await readPaintedAfterBack(page)).toEqual({
      frames: [settled],
      laterObservers: 0,
    })
  })
}

test('Back to Home: a first frame painted out of place is recorded', async ({
  page,
}) => {
  const settled = await leaveHomeFromChapter(page, 'discipline')
  await recordPainted(page)
  await misplaceFirstFrame(page)

  const { frames } = await readPaintedAfterBack(page)
  expect(frames).toContain(settled)
  expect(frames.length).toBeGreaterThan(1)
})

test('after the first frame the Block eases again', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  const block = page.locator(DRIVEN)
  await expect(block).toBeAttached()
  await expect(block).not.toHaveCSS('transition-duration', '0s')
  await expect(block.locator('> *').first()).not.toHaveCSS(
    'transition-duration',
    '0s',
  )
})

/** The page as far as the chapter after its Block: a paint mid-download. */
async function cutAfterBlock(page: Page) {
  await page.route(/\/(percorso|lavori\/sdk)?$/, async (route) => {
    const response = await route.fetch()
    const html = await response.text()
    const cut = html.indexOf('<section', html.indexOf('data-block=""'))
    await route.fulfill({ response, body: html.slice(0, cut) })
  })
}

for (const path of PAGES) {
  test(`${path}: the Block is in place while the page is still arriving`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.route(/\.js(\?|$)/, (route) => route.abort())
    await page.goto(path)
    const whole = await page.locator(BLOCK).boundingBox()

    await cutAfterBlock(page)
    await page.reload()
    await expect(page.getByRole('contentinfo')).toHaveCount(0)
    const arriving = await page.locator(BLOCK).boundingBox()
    expect(arriving?.x).toBeCloseTo(whole?.x ?? 0, 0)
    expect(arriving?.y).toBeCloseTo(whole?.y ?? 0, 0)
  })
}

/** The chapter index as drawn (each entry's ink and bar) and the header counter. */
async function readWhereShown(page: Page) {
  const entries = page
    .getByRole('navigation', { name: 'Capitoli' })
    .getByRole('button')
  const index = await entries.evaluateAll((buttons) =>
    buttons.map((button) => {
      const bar = button.lastElementChild
      return `${getComputedStyle(button).color} ${bar === null ? '' : getComputedStyle(bar).width}`
    }),
  )
  // The entry whose bar is long (`w-12`, 3rem): the chapter marked.
  const marked = await entries.evaluateAll((buttons) =>
    buttons
      .filter((button) => {
        const bar = button.lastElementChild
        return bar !== null && getComputedStyle(bar).width === '48px'
      })
      .map((button) => button.textContent.trim()),
  )
  const counter = await page.getByText(/^\d{3} \/ 100$/).textContent()
  return { index, marked, counter }
}

// The index marks the chapter the page lands on, and the counter says how far
// the reader is, as they will once the drive runs. Each page has six chapters
// of equal length, so an anchor lands at its chapter's start, index / 6.
for (const { path, chapter, counter } of [
  { path: '/#lavori', chapter: 'Lavori', counter: '033 / 100' },
  { path: '/percorso#competenze', chapter: 'Competenze', counter: '083 / 100' },
  { path: '/lavori/sdk#limiti', chapter: 'Limiti', counter: '067 / 100' },
]) {
  test(`${path}: before the scripts the index and the counter show the chapter`, async ({
    page,
  }) => {
    await openChapterLink(page, path, { width: 1280, height: 720 })
    const before = await readWhereShown(page)
    expect(before.counter).toBe(counter)
    expect(before.marked).toEqual([chapter])
    await waitForDrive(page)
    await page.waitForTimeout(SETTLE_MS)
    expect(await readWhereShown(page)).toEqual(before)
  })
}

test('/#lavori: the chapter index is faded from the first paint, before the scripts and after', async ({
  page,
}) => {
  await openChapterLink(page, '/#lavori', { width: 1280, height: 720 })
  const frame = findChapterIndexFrame(page)
  expect(
    await frame.evaluate((element) => getComputedStyle(element).opacity),
  ).toBe('0')
  await waitForDrive(page)
  await expect(frame).toHaveCSS('opacity', '0')
})

test('at 1366×600 the first paint is linear already, before the scripts', async ({
  page,
}) => {
  await openChapterLink(page, '/#lavori', { width: 1366, height: 600 })
  await expect(findChapterIndex(page)).toBeHidden()
  expect(
    await page
      .locator('[data-arriving-slab]')
      .evaluateAll((slabs) => slabs.filter((slab) => slab.checkVisibility())),
  ).toHaveLength(0)
})

test('the header counter shows only on a page with a Stage', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  await expect(page.getByText('000 / 100')).toBeVisible()
  await page.goto('/lavori')
  await expect(page.getByText('000 / 100')).toBeHidden()
})

// A click on the index sets the hash, which stays while the reader scrolls on.
test('a reload with a left-behind hash shows the chapter being read', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/#ai')
  await readChapter(page, 'discipline')
  await delayScripts(page)
  await page.reload({ waitUntil: 'commit' })
  await expect(page.locator('#discipline[data-here]')).toBeAttached()
  const { before, after } = await readBeforeAndDriven(page)
  expect(toCentre(after).left).toBeCloseTo(toCentre(before).left, -1)
  expect(toCentre(after).top).toBeCloseTo(toCentre(before).top, -1)
})

test('a reload with unreadable saved positions still goes to the anchor', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/#ai')
  await waitForDrive(page)
  // Without the browser's own restoring, which would hide a skipped anchor.
  await page.addInitScript(() => {
    history.scrollRestoration = 'manual'
    sessionStorage.setItem('tsr-scroll-restoration-v1_3', '{')
  })
  await delayScripts(page)
  await page.reload({ waitUntil: 'commit' })
  await expect(page.locator('#ai[data-here]')).toBeAttached()
})

/**
 * Records an element's computed `property` as each frame is painted, from the
 * moment the page has landed: before that it may be painted at its top.
 */
async function recordStyle(page: Page, selector: string, property: string) {
  // Read before each paint, as `recordPainted`, from the first frame on: the
  // script runs before the document has an element to put the mark in.
  await page.addInitScript(
    ([target, name]) => {
      window.blockFrames = []
      const mark = document.createElement('i')
      mark.style.cssText =
        'position:fixed;width:1px;height:1px;visibility:hidden'
      new ResizeObserver(() => {
        const element = document.querySelector(target ?? '')
        const hasLanded = document.querySelector('[data-here]') !== null
        if (hasLanded && element !== null) {
          const value = getComputedStyle(element).getPropertyValue(name ?? '')
          if (window.blockFrames.at(-1) !== value) {
            window.blockFrames.push(value)
          }
        }
      }).observe(mark)
      const resize = () => {
        if (!mark.isConnected) {
          document.documentElement.append(mark)
        }
        mark.style.width = mark.style.width === '1px' ? '2px' : '1px'
        requestAnimationFrame(resize)
      }
      requestAnimationFrame(resize)
    },
    [selector, property],
  )
}

/** The distinct values painted, the server's and then the drive's if it differs. */
async function readPainted(page: Page) {
  await waitForDrive(page)
  await page.waitForTimeout(SETTLE_MS)
  return page.evaluate(() => window.blockFrames)
}

// Within a chapter the Block has turned on from the chapter's start: the
// server's page already shows it there, so nothing turns as the drive starts.
test('a reload within a chapter paints the Block already turned', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  await readChapter(page, 'ai')
  await recordStyle(page, BLOCK, 'transform')
  await delayScripts(page)
  await page.reload()
  expect(await readPainted(page)).toHaveLength(1)
})

test('the layers of a chapter link are there from the first paint', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  // The faces' layer of the Block that opens.
  await recordStyle(page, '.group > :first-child', 'opacity')
  await delayScripts(page)
  await page.goto('/lavori/sdk#architettura')
  expect(await readPainted(page)).toEqual(['0'])
})

// Halfway into the opening chapter the layers have come apart: the server's
// page already shows them there, so nothing opens as the drive starts.
test('a reload within "architettura" paints the layers already apart', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/lavori/sdk')
  await readChapter(page, 'architettura')
  await recordStyle(page, '[data-layer]', 'transform')
  await delayScripts(page)
  await page.reload()
  expect(await readPainted(page)).toHaveLength(1)
})

test('the language button does not move as the page comes alive', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await delayScripts(page)
  await page.goto('/', { waitUntil: 'commit' })
  const button = page.locator('button:visible', { hasText: /^IT$/ })
  await expect(page.locator('section[data-here]')).toBeAttached()
  // A first layout asks for the web fonts, whose swap is not what moves here.
  await button.boundingBox()
  await page.evaluate(() => document.fonts.ready)
  const before = await button.boundingBox()
  await waitForDrive(page)
  await page.waitForTimeout(SETTLE_MS)
  expect(await button.boundingBox()).toEqual(before)
})

// Only the immersive layout opens the layers, or spreads the slabs: elsewhere
// neither is laid out, so neither turns up when finding in the page.
for (const [name, options] of [
  ['on a phone', { viewport: { width: 390, height: 844 }, hasTouch: true }],
  [
    'with reduced motion',
    { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' },
  ],
] as const) {
  test(`${name} neither the layers nor the slab copies are laid out`, async ({
    browser,
  }) => {
    const context = await browser.newContext(options)
    const page = await context.newPage()
    const readShown = (selector: string) =>
      page
        .locator(selector)
        .evaluateAll((elements) =>
          elements.filter((element) => element.checkVisibility()),
        )
    await page.goto('/lavori/sdk')
    // The Block's own; the chapter draws its layers for this layout.
    const layers = `${OPENABLE_BLOCK} [data-layer]`
    await expect(page.locator(layers).first()).toBeAttached()
    expect(await readShown(layers)).toHaveLength(0)
    await page.goto('/')
    await expect(page.locator('[data-arriving-slab]').first()).toBeAttached()
    expect(await readShown('[data-arriving-slab]')).toHaveLength(0)
    await context.close()
  })
}
