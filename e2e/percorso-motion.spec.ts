import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { PERCORSO_CHAPTERS } from './percorso-mockup.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'
import { applyCopyDifferences } from './visual/mockup-differences'
import {
  openMovingMockupFrame,
  readBlockPose,
  readEntrances,
} from './visual/mockup-motion'

/**
 * What a still picture hides, against the mockup `Percorso.dc.html`: the
 * entrances and their delays, where the Block is along the scroll and how a
 * drag turns it.
 */
const VIEWPORT = { width: 1440, height: 900 }
test.use({ viewport: VIEWPORT })

const toProgress = (chapterIndex: number) => (chapterIndex + 0.5) / 6

async function openPercorso(page: Page) {
  await page.goto('/percorso')
  await expect(findBlock(page)).toBeVisible()
}

test('every part arrives as in the mockup, with its delay', async ({
  page,
  context,
}) => {
  await openPercorso(page)
  const mockup = await context.newPage()
  for (const chapterIndex of [0, 1, 5]) {
    await scrollToProgress(page, toProgress(chapterIndex))
    await openMovingMockupFrame(mockup, 'Percorso', toProgress(chapterIndex))
    const chapter = PERCORSO_CHAPTERS[chapterIndex]
    await applyCopyDifferences(
      mockup,
      (await chapter?.differences(page, mockup)) ?? [],
    )
    const expected = await readEntrances(mockup)
    expect(expected.length).toBeGreaterThan(3)
    await expect
      .poll(() => readEntrances(page), {
        message: `chapter ${String(chapterIndex)}`,
      })
      .toEqual(expected)
  }
})

test('the Block turns with the scroll as in the mockup', async ({
  page,
  context,
}) => {
  await openPercorso(page)
  const mockup = await context.newPage()
  // Inside every chapter, off its middle: the turn and the drift both show.
  for (const progress of [0.03, 0.12, 0.2, 0.37, 0.55, 0.7, 0.86, 0.97]) {
    await scrollToProgress(page, progress)
    await waitForStillness(page)
    await openMovingMockupFrame(mockup, 'Percorso', progress)
    expect(await readBlockPose(page), `progress ${String(progress)}`).toEqual(
      await readBlockPose(mockup),
    )
  }
})

test('a drag turns the Block and leaves it on a face, as in the mockup', async ({
  page,
  context,
}) => {
  const progress = toProgress(1)
  await openPercorso(page)
  await scrollToProgress(page, progress)
  await waitForStillness(page)
  const box = await findBlock(page).boundingBox()
  const start = {
    left: (box?.x ?? 0) + (box?.width ?? 0) / 2,
    top: (box?.y ?? 0) + (box?.height ?? 0) / 2,
  }
  const end = { left: start.left + 60, top: start.top - 40 }
  await page.mouse.move(start.left, start.top)
  await page.mouse.down()
  await page.mouse.move(end.left, end.top, { steps: 6 })
  await waitForStillness(page)
  const pointer = {
    mx: (end.left / VIEWPORT.width) * 2 - 1,
    my: (end.top / VIEWPORT.height) * 2 - 1,
  }
  const mockup = await context.newPage()
  await openMovingMockupFrame(mockup, 'Percorso', progress, {
    state: { ...pointer, yaw: 27, pitch: 10, used: true, drag: true },
  })
  expect((await readBlockPose(page)).cube.matrix).toEqual(
    (await readBlockPose(mockup)).cube.matrix,
  )

  await page.mouse.up()
  await waitForStillness(page)
  // 27° past the first face: it goes back to it (`pUp`).
  await openMovingMockupFrame(mockup, 'Percorso', progress, {
    state: { ...pointer, yaw: 0, pitch: 0, used: true },
  })
  expect((await readBlockPose(page)).cube.matrix).toEqual(
    (await readBlockPose(mockup)).cube.matrix,
  )
})
