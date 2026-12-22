import { expect, type Page, test } from '@playwright/test'

import { startSlowDocumentServer } from './slow-document-server'
import { diffScreenshots } from './visual/pixel-diff'

/**
 * The frames the screen is really given while a page arrives in pieces over
 * cached stylesheets: each is blank or already the chapter's first frame.
 * `requestAnimationFrame` does not see a paint that comes mid-parse.
 */

/** The share of pixels two pictures of the same frame may differ in. */
const SAME_FRAME_RATIO = 0.001

/** Where a page is cut: inside the Block, and before the arrival script. */
const CUTS = {
  'in the Block': (html: string) => html.indexOf('data-block=""') + 1500,
  'before the arrival script': (html: string) =>
    html.lastIndexOf('<script', html.indexOf('tsr-scroll-restoration')),
}

let server: Awaited<ReturnType<typeof startSlowDocumentServer>>

test.beforeAll(async ({ baseURL }) => {
  server = await startSlowDocumentServer(baseURL ?? '')
})
test.afterAll(() => {
  server.close()
})
test.afterEach(() => {
  server.release()
})
test.use({ viewport: { width: 1440, height: 900 } })

/** Collects the frames presented from now on. */
async function filmFrames(page: Page): Promise<Buffer[]> {
  const frames: Buffer[] = []
  const session = await page.context().newCDPSession(page)
  session.on('Page.screencastFrame', ({ data, sessionId }) => {
    frames.push(Buffer.from(data, 'base64'))
    void session.send('Page.screencastFrameAck', { sessionId })
  })
  await session.send('Page.startScreencast', { format: 'png' })
  return frames
}

/** A plain colour over the whole page, to tell its frames from the next's. */
async function cover(page: Page) {
  await page.evaluate(() => {
    const sheet = document.createElement('dialog')
    sheet.style.cssText =
      'position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;border:0;background:#f0f'
    document.body.append(sheet)
    sheet.showModal()
  })
}

/** How many of the frames are neither blank nor the arrived frame. */
async function countWrongFrames(
  page: Page,
  frames: readonly Buffer[],
  right: readonly Buffer[],
) {
  const scratch = await page.context().newPage()
  let wrong = 0
  for (const frame of frames) {
    const ratios: number[] = []
    for (const expected of right) {
      ratios.push((await diffScreenshots(scratch, expected, frame, [])).ratio)
    }
    if (Math.min(...ratios) > SAME_FRAME_RATIO) {
      wrong += 1
      await test.info().attach(`wrong-${String(wrong)}`, {
        body: frame,
        contentType: 'image/png',
      })
    }
  }
  await scratch.close()
  return wrong
}

async function expectOnlyRightFrames(
  page: Page,
  blank: Buffer,
  arrive: () => Promise<unknown>,
) {
  const frames = await filmFrames(page)
  await arrive()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(300)
  const arrived = await page.screenshot()
  expect(frames.length).toBeGreaterThan(0)
  expect(await countWrongFrames(page, frames, [arrived, blank])).toBe(0)
}

async function readChapter(page: Page, id: string) {
  await expect(page.locator('[role="group"] [data-block]')).toBeAttached()
  await page.locator(`#${id}`).evaluate((section) => {
    const { top, height } = section.getBoundingClientRect()
    window.scrollTo(0, window.scrollY + top + height / 4)
  })
  await page.waitForTimeout(800)
}

for (const [cutName, cut] of Object.entries(CUTS)) {
  for (const [path, id] of [
    ['/', 'ai'],
    ['/lavori/sdk', 'limiti'],
  ] as const) {
    test(`${path} reloaded in "${id}", cut ${cutName}: no other frame first`, async ({
      page,
    }) => {
      await page.goto(`${server.origin}${path}`)
      await readChapter(page, id)
      await cover(page)
      const covered = await page.screenshot()
      server.hold(cut)
      await expectOnlyRightFrames(page, covered, () => page.reload())
    })
  }

  for (const path of ['/#ai', '/lavori/sdk#architettura']) {
    test(`${path} on a second visit, cut ${cutName}: no other frame first`, async ({
      page,
    }) => {
      server.hold(cut)
      await page.goto(`${server.origin}${path}`)
      await page.goto('about:blank')
      const blank = await page.screenshot()
      await expectOnlyRightFrames(page, blank, () =>
        page.goto(`${server.origin}${path}`),
      )
    })
  }
}

/** The first paint's wait for the arrival script, in the head. */
const ARRIVAL_LINK = 'head link[rel="expect"][href="#arrival-end"]'

test('only a page with a Stage is served waiting for the arrival script', async ({
  request,
}) => {
  for (const [path, links] of [
    ['/', 1],
    ['/percorso', 1],
    ['/lavori/sdk', 1],
    ['/note', 0],
    ['/lavori', 0],
  ] as const) {
    const html = await (await request.get(path)).text()
    const head = html.slice(0, html.indexOf('</head>'))
    expect(head.match(/rel="expect"/g)?.length ?? 0, path).toBe(links)
    if (links === 1) {
      expect(head, path).toContain('blocking="render"')
      expect(head, path).toContain('media="(min-width: 1024px)')
      expect(html, path).toContain('id="arrival-end"')
    }
  }
})

// A link added once the body exists holds nothing back.
test('after a client navigation the page is painted as ever', async ({
  page,
}) => {
  await page.goto('/note')
  await expect(page.locator(ARRIVAL_LINK)).toHaveCount(0)
  await page.getByRole('link', { name: 'Percorso' }).first().click()
  await expect(page.locator(ARRIVAL_LINK)).toHaveCount(1)
  await expect(page.locator('[role="group"] [data-block]')).toBeAttached()
  await page.getByRole('link', { name: 'Note' }).first().click()
  await expect(page.locator(ARRIVAL_LINK)).toHaveCount(0)
  await page.screenshot({ timeout: 5000 })
})
