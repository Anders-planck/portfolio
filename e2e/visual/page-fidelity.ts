import { writeFile } from 'node:fs/promises'

import {
  type Browser,
  type BrowserContext,
  expect,
  type Locator,
  type Page,
  test,
} from '@playwright/test'

import { waitForEntrances } from '../stillness.fixture'
import { FREEZE_MOTION_CSS, openMockupFrame } from './mockup-page'
import { diffScreenshots, type MaskedArea } from './pixel-diff'

export const VIEWPORT = { width: 1440, height: 900 }

/**
 * The header is the shared one, not the mockup's of the page (resolution 1);
 * its own specs check it (site-shell, header).
 */
export const HEADER_MASK = { left: 0, top: 0, width: 1440, height: 88 }

/** The large-screen boards' window (block 9), but for those drawn otherwise. */
export const LARGE_VIEWPORT = { width: 2560, height: 1440 }

/** `HEADER_MASK`'s height in rem: on a large screen it grows with the page. */
const HEADER_MASK_HEIGHT_REM = 5.5

/** The root's font size in px: what a rem is on this page (block 9). */
export const readRootFontSizePx = (page: Page) =>
  page.evaluate(() =>
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
  )

/** Where the first thing in a header starts and the last one ends. */
export function readHeaderEdges(header: Locator) {
  return header.evaluate((root) => {
    const boxes = [...root.querySelectorAll('*')]
      .map((element) => element.getBoundingClientRect())
      .filter((box) => box.width > 0 && box.height > 0)
    return {
      left: Math.min(...boxes.map((box) => box.left)),
      right: Math.max(...boxes.map((box) => box.right)),
    }
  })
}

/** `HEADER_MASK` on a page of any width, as tall as the root's rem makes it. */
export async function readHeaderMask(page: Page): Promise<MaskedArea> {
  const rootFontSizePx = await readRootFontSizePx(page)
  return {
    left: 0,
    top: 0,
    width: page.viewportSize()?.width ?? VIEWPORT.width,
    height: Math.ceil(HEADER_MASK_HEIGHT_REM * rootFontSizePx),
  }
}

/** Every pixel the box touches: one that ends mid-pixel shades it too. */
function toWholePixels(box: {
  x: number
  y: number
  width: number
  height: number
}): MaskedArea {
  const left = Math.floor(box.x)
  const top = Math.floor(box.y)
  return {
    left,
    top,
    width: Math.ceil(box.x + box.width) - left,
    height: Math.ceil(box.y + box.height) - top,
  }
}

/**
 * The portraits on screen, where their parts settle: a mockup draws its
 * portrait as a component its frame does not render.
 */
export async function readPortraitMasks(page: Page): Promise<MaskedArea[]> {
  await waitForEntrances(page)
  const boxes = await Promise.all(
    (await page.locator('[data-ritratto]').filter({ visible: true }).all()).map(
      (portrait) => portrait.boundingBox(),
    ),
  )
  return boxes.flatMap((box) => (box === null ? [] : [toWholePixels(box)]))
}

/** The site footer from where it starts on screen (the boards draw none). */
export async function readFooterMask(page: Page): Promise<MaskedArea> {
  const viewport = page.viewportSize() ?? VIEWPORT
  const box = await page.getByRole('contentinfo').boundingBox()
  const top = Math.min(Math.floor(box?.y ?? viewport.height), viewport.height)
  return {
    left: 0,
    top,
    width: viewport.width,
    height: viewport.height - top,
  }
}

/**
 * A page against its mockup, pixel by pixel: the noise floor is the mockup
 * against a second render of itself, and the page may sit this far above it.
 * The Home's chapters measure at most 0.001% on macOS, and square corners
 * alone 0.011-0.027%.
 */
const NOISE_MARGIN = 0.00008

/**
 * Controls the mockup draws with a native element Chromium rasterizes its own
 * way: their edges cannot land on the same pixels. Outside `areas` the frame
 * answers to `NOISE_MARGIN`; with them counted, to `margin`.
 */
export interface Rasterized {
  areas: MaskedArea[]
  margin: number
}

/** A PNG's width and height, from its header. */
function toSize(png: Buffer) {
  return [png.readUInt32BE(16), png.readUInt32BE(20)]
}

/**
 * The frame, or one element of it on whole pixels: a box half a pixel off
 * the grid is photographed one pixel wider.
 */
async function shoot(page: Page, element: Locator | undefined) {
  if (element === undefined) {
    return page.screenshot()
  }
  const box = await element.boundingBox()
  if (box === null) {
    throw new Error('the compared element is not on screen')
  }
  const whole = (key: keyof typeof box) => Math.round(box[key])
  return page.screenshot({
    clip: {
      width: whole('width'),
      height: whole('height'),
      // `clip` names its corner with one letter, which `id-length` refuses.
      ...(Object.fromEntries([
        ['x', whole('x')],
        ['y', whole('y')],
      ]) as Record<'x' | 'y', number>),
    },
  })
}

export interface MockupShot {
  name: string
  state?: Record<string, unknown>
  props?: Record<string, unknown>
  /** Changes the mockup's source before it renders. */
  rewrite?: (source: string) => string
  progress?: number
  /** Changes the mockup before it is photographed: a resolution's difference. */
  prepare?: (mockup: Page) => Promise<void>
}

export async function expectToOverlayMockup({
  page,
  browser,
  label,
  mockup,
  masks = [],
  part,
  rasterized,
}: {
  page: Page
  browser: Browser
  label: string
  mockup: MockupShot
  masks?: MaskedArea[]
  /** Compare one element of each instead of the two frames. */
  part?: { live: Locator; mockup: (mockup: Page) => Locator }
  rasterized?: Rasterized
}) {
  const viewport = page.viewportSize()
  if (viewport === null) {
    throw new Error('the page has no viewport')
  }
  await waitForEntrances(page)
  await page.addStyleTag({ content: FREEZE_MOTION_CSS })
  await page.evaluate(() => document.fonts.ready)
  const liveShot = await shoot(page, part?.live)
  const { baseURL } = test.info().project.use
  const context = await browser.newContext({
    viewport,
    ...(baseURL !== undefined && { baseURL }),
  })
  const shootMockup = async () => {
    const mockupPage = await context.newPage()
    await openMockupFrame(mockupPage, mockup.name, mockup.progress ?? 0, {
      ...(mockup.state && { state: mockup.state }),
      ...(mockup.props && { props: mockup.props }),
      ...(mockup.rewrite && { rewrite: mockup.rewrite }),
    })
    await mockup.prepare?.(mockupPage)
    return shoot(mockupPage, part?.mockup(mockupPage))
  }
  const mockupShot = await shootMockup()
  // The pixel diff walks both frames row by row: they must be the same size.
  expect(toSize(liveShot), label).toEqual(toSize(mockupShot))
  await expectFramesToOverlay({
    context,
    label,
    liveShot,
    mockupShot,
    shootMockup,
    masks,
    ...(rasterized && { rasterized }),
  })
}

/**
 * Judges two frames already taken, keeps the mockup, the live frame and the
 * diff in the test's output for whoever reads the report, and closes
 * `context`, the mockup's.
 */
export async function expectFramesToOverlay({
  context,
  label,
  liveShot,
  mockupShot,
  shootMockup,
  masks,
  rasterized,
}: {
  context: BrowserContext
  label: string
  liveShot: Buffer
  mockupShot: Buffer
  /** A second render of the mockup, for the noise floor. */
  shootMockup: () => Promise<Buffer>
  masks: MaskedArea[]
  rasterized?: Rasterized
}) {
  const scratchPage = await context.newPage()
  const floor = await diffScreenshots(
    scratchPage,
    mockupShot,
    await shootMockup(),
    masks,
  )
  const diff = await diffScreenshots(scratchPage, mockupShot, liveShot, masks)
  const outside =
    rasterized &&
    (await diffScreenshots(scratchPage, mockupShot, liveShot, [
      ...masks,
      ...rasterized.areas,
    ]))
  await context.close()
  for (const [suffix, body] of [
    ['mockup', mockupShot],
    ['live', liveShot],
    ['diff', diff.image],
  ] as const) {
    const path = test.info().outputPath(`${label}-${suffix}.png`)
    await writeFile(path, body)
    await test.info().attach(`${label}-${suffix}`, {
      path,
      contentType: 'image/png',
    })
  }
  const measured = `${label}: floor ${(floor.ratio * 100).toFixed(3)}%, measured ${(diff.ratio * 100).toFixed(3)}%`
  test
    .info()
    .annotations.push({ type: 'differing share', description: measured })
  process.stdout.write(`FIDELITY ${measured}\n`)
  if (outside) {
    expect(
      outside.ratio,
      `${label} outside the native controls`,
    ).toBeLessThanOrEqual(floor.ratio + NOISE_MARGIN)
  }
  expect(
    diff.ratio,
    `${label}, differing at ${diff.where}`,
  ).toBeLessThanOrEqual(floor.ratio + (rasterized?.margin ?? NOISE_MARGIN))
}
