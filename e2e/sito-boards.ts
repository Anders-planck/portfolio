import { type Browser, expect, type Locator, type Page } from '@playwright/test'

import { waitForStillness } from './stillness.fixture'
import { cutSelectArrows } from './visual/cms-board'
import { FREEZE_MOTION_CSS, openMockupFrame } from './visual/mockup-page'
import { expectFramesToOverlay } from './visual/page-fidelity'
import { PHONE } from './visual/phone-board'
import type { MaskedArea } from './visual/pixel-diff'

/**
 * The data of the "Sito" boards, answered on the wire like
 * `visual/convex-stub.ts`, with one thing more: a value may depend on the
 * query's arguments, since a screen reads several drafts through one query.
 */

type Answer = unknown

interface ClientMessage {
  modifications?: {
    queryId: number
    udfPath?: string
    args?: Record<string, unknown>[]
  }[]
}

interface ServerMessage {
  modifications?: { queryId: number; type: string; value?: unknown }[]
}

const SHELL_ANSWERS: Record<string, Answer> = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
}

/** The time every board says it was saved at, in the machine's zone. */
export const BOARD_SAVED_AT = new Date(2026, 11, 22, 14, 32).getTime()

/**
 * Stubs the shell's queries and the screen's: `values` by query path,
 * `drafts` (`content:getEditableDraft`) by the draft's collection.
 */
export async function stubSiteBoard(
  page: Page,
  values: Readonly<Record<string, Answer>>,
  drafts: Readonly<Record<string, Answer>> = {},
): Promise<void> {
  const answers = { ...SHELL_ANSWERS, ...values }
  await page.routeWebSocket(/\/api\/.*sync/, (socket) => {
    const server = socket.connectToServer()
    const stubbed = new Map<number, Answer>()
    socket.onMessage((message) => {
      const sent = JSON.parse(String(message)) as ClientMessage
      for (const { queryId, udfPath, args } of sent.modifications ?? []) {
        if (udfPath === undefined) {
          continue
        }
        const collection = String(args?.[0]?.collection)
        if (udfPath === 'content:getEditableDraft' && collection in drafts) {
          stubbed.set(queryId, drafts[collection])
        } else if (udfPath in answers) {
          const answer = answers[udfPath]
          // An answer that depends on what was asked is a function of it.
          stubbed.set(
            queryId,
            typeof answer === 'function'
              ? (answer as (asked: unknown) => unknown)(args?.[0])
              : answer,
          )
        }
      }
      server.send(message)
    })
    server.onMessage((message) => {
      const received = JSON.parse(String(message)) as ServerMessage
      for (const change of received.modifications ?? []) {
        if (stubbed.has(change.queryId)) {
          change.type = 'QueryUpdated'
          change.value = stubbed.get(change.queryId)
        }
      }
      socket.send(JSON.stringify(received))
    })
  })
}

const chapter = (key: string, scrollShare: number, source: string) => ({
  key,
  scrollShare,
  isVisible: true,
  source,
})

const chapterCopy = (
  chapterKey: string,
  eyebrow: string,
  title: string,
  ctas: { label: string; href: string }[] = [],
) => ({ chapterKey, eyebrow, title, body: '', points: [], ctas })

/** Home's six chapters as `Pagine` draws them. */
export const BOARD_PAGE_DRAFT = {
  collection: 'page',
  revision: 3,
  savedAt: BOARD_SAVED_AT,
  fields: {
    chapters: [
      chapter('hero', 15, 'profile'),
      chapter('discipline', 18, 'faces'),
      chapter('lavori', 20, 'projects'),
      chapter('ai', 16, 'page'),
      chapter('percorso', 16, 'milestones'),
      chapter('contatti', 15, 'contacts'),
    ],
  },
  content: {
    chapters: [
      chapterCopy('hero', 'Hero', ''),
      chapterCopy(
        'discipline',
        'Discipline',
        'Quattro strati dello stesso lavoro.',
      ),
      chapterCopy('lavori', 'Lavori', 'Ogni lastra è un progetto.', [
        { label: 'Tutti i lavori', href: '/lavori' },
      ]),
      chapterCopy('ai', 'AI', 'Gli agenti propongono, io rivedo.'),
      chapterCopy('percorso', 'Percorso', 'Da Ferrara, un passo alla volta.'),
      chapterCopy('contatti', 'Contatti', 'Parliamo del tuo progetto.'),
    ],
  },
}

export const BOARD_PROFILE_DRAFT = {
  collection: 'profile',
  revision: 1,
  savedAt: BOARD_SAVED_AT,
  fields: {},
  content: { titleLine1: 'Software', titleLine2: 'Engineer.' },
}

const motion = (
  chapterKey: string,
  [turnDeg, scale, xRem]: [number, number, number],
  arrangement = 'block',
) => ({
  chapterKey,
  turnDeg,
  scale,
  stageOffset: { xRem, yRem: 0 },
  arrangement,
  turnEasing: 'linear',
})

/**
 * Home's scene as `Scena` draws it. The hero's turn shows nowhere but in the
 * drawing, so it is the one that leaves the Block at the board's -52°; the tilt
 * is the drawing's 12° (the board's own field says 14°).
 */
export const BOARD_SCENE_DRAFT = {
  collection: 'scene',
  revision: 5,
  savedAt: BOARD_SAVED_AT,
  fields: {
    faces: [
      { key: 'frontend', year: 2026, projectKey: 'madisoft' },
      { key: 'backend', year: 2026, projectKey: 'sdk' },
      { key: 'mobile', year: 2025, projectKey: 'expo' },
      { key: 'ai', year: 2026, projectKey: 'pizzeria' },
    ],
    size: 'medium',
    perspective: 'midrange',
    tiltDeg: 12,
    chapterMotion: [
      motion('hero', [-114.5, 1, 16]),
      motion('discipline', [85, 0.82, 16], 'disassemble'),
      motion('lavori', [0, 1, 0], 'gallery'),
      motion('ai', [70, 0.62, 22]),
      motion('percorso', [70, 0.62, 22]),
      motion('contatti', [50, 0.75, 16]),
    ],
    drag: { isEnabled: true, pitchLimitDeg: 20 },
    pointerFollow: {
      isEnabled: true,
      yawDeg: 30,
      pitchDeg: 10,
      afterTurnDeg: 6,
    },
  },
  content: {
    faces: [
      { faceKey: 'frontend', label: 'Frontend' },
      { faceKey: 'backend', label: 'Backend' },
      { faceKey: 'mobile', label: 'Mobile nativo' },
      { faceKey: 'ai', label: 'AI controllata' },
    ],
  },
}

export const BOARD_SCENE_PROJECTS = [
  { key: 'madisoft', title: 'Madisoft', colorToken: 'surface' },
  { key: 'sdk', title: 'SDK e-receipts', colorToken: 'blue' },
  { key: 'expo', title: 'Expo Mutual TLS', colorToken: 'accent' },
  {
    key: 'pizzeria',
    title: 'Ordini da QR per una pizzeria',
    colorToken: 'orange',
  },
]

/**
 * The boards' phone fields are 40px; under a finger ours are 44px, as every
 * control is (the theme's touch rule). A select is a field too.
 */
export async function writeTouchFields(mockup: Page) {
  await mockup.addStyleTag({
    content: '.ph input.in, .ph select.in { min-height: 44px }',
  })
}

/* eslint-disable id-length -- Playwright's clip and the canvas take x and y. */

/** What a slider's strip looks like, in whole pixels of its own box. */
export interface SliderDrawing {
  trackLeft: number
  trackRight: number
  trackHeight: number
  thumbHeight: number
  thumbCenter: number
  fillColor: number[]
  trackColor: number[]
  thumbColor: number[]
}

/** The 24px of a slider whose box starts at `x`, `y`, rounded to the screen. */
export function toSliderStrip(box: { x: number; y: number; width: number }) {
  return {
    x: Math.round(box.x),
    y: Math.floor(box.y),
    width: Math.round(box.width),
    height: 25,
  }
}

/**
 * Reads a slider off a picture of it: a native range has no parts to measure,
 * so page and board are both measured from what they paint.
 */
export async function readSliderDrawing(
  page: Page,
  clip: ReturnType<typeof toSliderStrip>,
): Promise<SliderDrawing> {
  const picture = await page.screenshot({ clip })
  return page.evaluate(
    async (source) => {
      const image = new Image()
      image.src = source
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')
      context?.drawImage(image, 0, 0)
      const read = (x: number, y: number) => [
        ...(context?.getImageData(x, y, 1, 1).data.slice(0, 3) ?? []),
      ]
      // Anything a finger can tell from the white sheet behind.
      const isPainted = (x: number, y: number) =>
        read(x, y).some((channel) => channel < 247)
      const rows = [...Array.from({ length: image.height }).keys()]
      const heights = [...Array.from({ length: image.width }).keys()].map(
        (x) => rows.filter((y) => isPainted(x, y)).length,
      )
      const trackLeft = heights.findIndex((height) => height > 0)
      const toLastIndex = (matches: (height: number) => boolean) =>
        heights.length - 1 - [...heights].reverse().findIndex(matches)
      const trackRight = toLastIndex((height) => height > 0)
      const trackHeight = heights[trackRight - 10] ?? 0
      const thumbHeight = Math.max(...heights)
      const isThumb = (height: number) => height > trackHeight + 1
      const thumbCenter =
        (heights.findIndex(isThumb) + toLastIndex(isThumb)) / 2
      const middle = rows.filter((y) => isPainted(trackRight - 10, y))
      const y = middle[Math.floor(middle.length / 2)] ?? 0
      return {
        trackLeft,
        trackRight,
        trackHeight,
        thumbHeight,
        thumbCenter,
        fillColor: read(trackLeft + 10, y),
        trackColor: read(trackRight - 10, y),
        thumbColor: read(Math.round(thumbCenter), y),
      }
    },
    `data:image/png;base64,${picture.toString('base64')}`,
  )
}

/** Where a value falls between a field's limits, from 0 to 1. */
export function toSliderShare(
  value: number,
  { min, max }: { min: number; max: number },
) {
  return (value - min) / (max - min)
}

/**
 * The boards' ranges run 0 to 100 on whole numbers: each is given the share its
 * value really has of its field's limits, in the order the panel lists them.
 */
export async function writeSliderShares(
  mockup: Page,
  shares: number[],
  selector = 'aside input[type=range]',
) {
  await mockup.locator(selector).evaluateAll((ranges, list) => {
    for (const [index, range] of (ranges as HTMLInputElement[]).entries()) {
      const share = list[index]
      if (share !== undefined) {
        range.step = 'any'
        range.value = String(share * 100)
      }
    }
  }, shares)
}

/**
 * One slider allowed exactly 1px between the two paints, by name, with its
 * three numbers: where the thumb is laid out, and where the page and the board
 * paint it, the browser having rounded them to opposite sides.
 */
export interface RoundedApart {
  laidOut: number
  page: number
  board: number
}

/** Page against board: under 1px apart, the same three colours. */
export function expectSameSlider(
  live: SliderDrawing,
  drawn: SliderDrawing | undefined,
  roundedApart?: RoundedApart,
) {
  const parts = [
    'trackLeft',
    'trackRight',
    'trackHeight',
    'thumbHeight',
  ] as const
  for (const part of parts) {
    expect(Math.abs(live[part] - (drawn?.[part] ?? 0)), part).toBeLessThan(1)
  }
  const apart = Math.abs(live.thumbCenter - (drawn?.thumbCenter ?? 0))
  if (roundedApart === undefined) {
    expect(apart, 'thumbCenter').toBeLessThan(1)
  } else {
    expect(apart, 'thumbCenter').toBe(
      Math.abs(roundedApart.page - roundedApart.board),
    )
  }
  for (const part of ['fillColor', 'trackColor', 'thumbColor'] as const) {
    expect(live[part], part).toEqual(drawn?.[part])
  }
}

export async function toBox(element: Locator) {
  const box = await element.boundingBox()
  if (box === null) {
    throw new Error('not on screen')
  }
  return box
}

/** The field's box of each live slider, in the 24px the boards draw it in. */
export async function readSliderBoxes(
  page: Page,
  controls = page.locator('.astryx-slider-control'),
) {
  const boxes = []
  for (const control of await controls.all()) {
    const field = await toBox(control)
    const thumb = await toBox(control.getByRole('slider'))
    // The control is 2px wider on each side, and 44px high under a finger.
    boxes.push({
      thumb: thumb.x + thumb.width / 2,
      x: field.x + 2,
      y: field.y + (field.height - 24) / 2,
      width: field.width - 4,
    })
  }
  return boxes
}

/** Where a strip's thumb is painted, on the page it was pictured from. */
export function toPaintedCenter(
  { thumbCenter }: SliderDrawing,
  box: { x: number },
) {
  // The centre of the pixels painted, not the index of the middle one.
  return Math.round(box.x) + thumbCenter + 0.5
}

/**
 * Whatever the board draws: the visible thumb is laid out 8px in from the
 * start of the track plus its share of what is left, within half a pixel, and
 * painted under 1px from there.
 */
export function expectThumbAtShare(
  drawing: SliderDrawing,
  box: { x: number; width: number; thumb: number },
  share: number,
) {
  const expected = box.x + 8 + share * (box.width - 16)
  expect(Math.abs(box.thumb - expected), 'laid out').toBeLessThanOrEqual(0.5)
  expect(
    Math.abs(toPaintedCenter(drawing, box) - box.thumb),
    'painted',
  ).toBeLessThan(1)
}

/**
 * A native select laid out before Figtree arrived keeps the fallback font's
 * baseline: 1px above where the same select paints once laid out again. Its
 * own CSS and values are untouched.
 */
export async function relayoutSelects(mockup: Page) {
  await mockup.locator('select').evaluateAll((selects: HTMLSelectElement[]) => {
    for (const select of selects) {
      select.style.display = 'none'
      select.getBoundingClientRect()
      select.style.display = ''
    }
  })
}

/**
 * The live sliders, measured from what they paint. Chromium paints a native
 * range on whole pixels and the theme's slider sits where its share of the
 * width falls, at a fraction: the pictures leave their strips out, and each
 * slider is measured instead, against the board and against its own value.
 */
export async function readLiveSliders(page: Page, controls?: Locator) {
  // A sheet still sliding in reads as something else.
  await waitForStillness(page)
  const boxes = await readSliderBoxes(page, controls)
  const drawings = []
  for (const box of boxes) {
    drawings.push(await readSliderDrawing(page, toSliderStrip(box)))
  }
  return { boxes, drawings }
}

export async function readDrawnSliders(
  mockup: Page,
  selector = 'aside input[type=range]',
) {
  const drawings = []
  for (const range of await mockup.locator(selector).all()) {
    const box = await range.boundingBox()
    drawings.push(
      await readSliderDrawing(
        mockup,
        toSliderStrip(box ?? { x: 0, y: 0, width: 0 }),
      ),
    )
  }
  return drawings
}

export function expectSliders(
  live: Awaited<ReturnType<typeof readLiveSliders>>,
  drawn: Awaited<ReturnType<typeof readDrawnSliders>>,
  shares: number[],
  roundedApart: Readonly<Record<number, RoundedApart>> = {},
) {
  expect(live.drawings).toHaveLength(shares.length)
  for (const [index, drawing] of live.drawings.entries()) {
    const box = live.boxes[index] ?? { x: 0, width: 0, thumb: 0 }
    const board = drawn[index]
    const apart = roundedApart[index]
    expectSameSlider(drawing, board, apart)
    expectThumbAtShare(drawing, box, shares[index] ?? 0)
    // The board's native range is held to the same place.
    if (board !== undefined) {
      const painted = toPaintedCenter(board, box)
      expect(Math.abs(painted - box.thumb), 'board painted').toBeLessThan(1)
      if (apart !== undefined) {
        expect([
          Number(box.thumb.toFixed(2)),
          toPaintedCenter(drawing, box),
          painted,
        ]).toEqual([apart.laidOut, apart.page, apart.board])
      }
    }
  }
}

/** The strips of the live sliders, to leave out of the pictures. */
export function toSliderMasks(
  boxes: Awaited<ReturnType<typeof readSliderBoxes>> = [],
) {
  return boxes.map((box) => {
    const { x, y, width, height } = toSliderStrip(box)
    return { left: x, top: y, width, height }
  })
}

/** The appearance the Animazioni boards draw, the site words left unset. */
export const BOARD_APPEARANCE_DRAFT = {
  collection: 'appearance',
  revision: 3,
  savedAt: BOARD_SAVED_AT,
  fields: {
    theme: {
      basePx: 16,
      ratio: 1.25,
      fonts: { body: 'Figtree', heading: 'Figtree', code: 'ui-monospace' },
      radiusMultiplier: 1,
      mode: 'system',
    },
    motion: {
      tempo: 1,
      character: 'standard',
      entryDistancePx: 28,
      staggerDelayMs: 60,
      lineDelayMs: 70,
      cursor: {
        isEnabled: true,
        ringInertia: 0.18,
        ringDiameterPx: 32,
        linkDiameterPx: 56,
        labelDiameterPx: 84,
      },
      magnetic: { radiusPx: 200, strength: 0.35, textStrength: 0.12 },
      cardTilt: { pitchDeg: 6, yawDeg: 8 },
      entries: {
        titleLines: true,
        staggeredLists: true,
        readingBar: true,
        tocFollowsScroll: true,
      },
      cursorLabels: { slab: '', note: '', block: '' },
    },
  },
  content: {},
}

/**
 * The signs before the boards' behaviour rows (↻ ↔ ✓) are not in Figtree, and
 * the board's page falls back to other fonts than the app's: given the theme's
 * own stack, both pick the same one.
 */
export async function writeRowMarkFont(mockup: Page) {
  await mockup.addStyleTag({
    content: '.th { font-family: Figtree, system-ui, sans-serif }',
  })
}

/**
 * A phone sheet as the screen shows it, veil and page included: the board's
 * footer sticks to the window as ours does, so nothing of the board is sized
 * by hand. `expectToOverlayCmsBoard` pictures the whole page instead, and
 * this page goes on under the sheet.
 */
export async function expectSheetScreenToOverlay(
  { page, browser }: { page: Page; browser: Browser },
  board: string,
  prepare: (mockup: Page) => Promise<void>,
  masks: MaskedArea[],
) {
  await page.addStyleTag({ content: FREEZE_MOTION_CSS })
  await cutSelectArrows(page)
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })
  const liveShot = await page.screenshot()
  const viewport = page.viewportSize()
  const context = await browser.newContext({
    ...PHONE,
    ...PHONE.contextOptions,
    ...(viewport && { viewport }),
  })
  const shootMockup = async () => {
    const mockup = await context.newPage()
    await openMockupFrame(mockup, `cms/${board}`, 0, {})
    await cutSelectArrows(mockup)
    await prepare(mockup)
    return mockup.screenshot()
  }
  await expectFramesToOverlay({
    context,
    label: board,
    liveShot,
    mockupShot: await shootMockup(),
    shootMockup,
    masks,
  })
}

/** The box of each select on screen, in the order it lists them. */
export async function readSelectBoxes(page: Page) {
  const boxes = []
  for (const select of await page.locator('select, .astryx-selector').all()) {
    const box = await select.boundingBox()
    if (box !== null) {
      boxes.push(box)
    }
  }
  return boxes
}

/**
 * On Linux the pictures lose the selects' right end (`cutSelectArrows`): their
 * boxes are compared by number, so only the native drawing goes unseen.
 */
export function expectSameSelects(
  live: Awaited<ReturnType<typeof readSelectBoxes>>,
  drawn: Awaited<ReturnType<typeof readSelectBoxes>>,
) {
  expect(live.length).toBeGreaterThan(0)
  expect(live).toHaveLength(drawn.length)
  for (const [index, box] of live.entries()) {
    for (const side of ['x', 'y', 'width', 'height'] as const) {
      const apart = Math.abs(box[side] - (drawn[index]?.[side] ?? 0))
      expect(apart, `select ${String(index)} ${side}`).toBeLessThanOrEqual(1)
    }
  }
}

/**
 * Keeps the screen's edits off the backend: what a test types into a real
 * draft is never saved, so no later test reads or publishes it.
 */
export async function keepDraft(page: Page): Promise<void> {
  await page.routeWebSocket(/\/api\/.*sync/, (socket) => {
    const server = socket.connectToServer()
    socket.onMessage((message) => {
      if (!String(message).includes('"type":"Mutation"')) {
        server.send(message)
      }
    })
  })
}

/** How many saves the backend has answered to this page since now. */
export function countSaves(page: Page): () => number {
  let count = 0
  page.on('websocket', (socket) => {
    socket.on('framereceived', ({ payload }) => {
      if (String(payload).includes('"MutationResponse"')) {
        count += 1
      }
    })
  })
  return () => count
}
