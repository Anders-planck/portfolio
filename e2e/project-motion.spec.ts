import { expect, type Page, test } from '@playwright/test'

import { findBlock } from './immersive-stage.fixture'
import { applyProjectDifferences, PROJECTS } from './project-mockup.fixture'
import { waitForStillness } from './stillness.fixture'
import { scrollToProgress } from './visual/home-frame'
import {
  openMovingMockupFrame,
  readBlockPose,
  readEntrances,
} from './visual/mockup-motion'

/**
 * What a still picture hides, against the mockup `ProgettoView.dc.html`: the
 * entrances and their delays, where the Block is along the scroll and how a
 * drag turns it. The nine pages share the engine, so they are read on one
 * project: sdk, whose figures with no source are the last two, so that the
 * others arrive when the mockup's first two do.
 */
const VIEWPORT = { width: 1440, height: 900 }
test.use({ viewport: VIEWPORT })

const toProgress = (chapterIndex: number) => (chapterIndex + 0.5) / 6
const PROPS = { props: { slug: 'sdk' } }

async function openProject(page: Page) {
  await page.goto('/lavori/sdk')
  await expect(findBlock(page)).toBeVisible()
}

test('every part arrives as in the mockup, with its delay', async ({
  page,
  context,
}) => {
  const project = PROJECTS.find(({ slug }) => slug === 'sdk')
  if (project === undefined) {
    throw new Error('no differences for sdk')
  }
  await openProject(page)
  const mockup = await context.newPage()
  for (let chapterIndex = 0; chapterIndex < 6; chapterIndex += 1) {
    await scrollToProgress(page, toProgress(chapterIndex))
    await openMovingMockupFrame(
      mockup,
      'ProgettoView',
      toProgress(chapterIndex),
      PROPS,
    )
    await applyProjectDifferences(mockup, project, chapterIndex)
    const expected = await readEntrances(mockup)
    expect(expected.length).toBeGreaterThan(2)
    await expect
      // The place and the previous project are resolution 6's.
      .poll(
        async () =>
          (await readEntrances(page)).filter(
            (line) => !/^(\d\/9 ·|Lavoroprecedente)/.test(line),
          ),
        {
          message: `chapter ${String(chapterIndex)}`,
        },
      )
      .toEqual(expected)
  }
})

test('the Block turns with the scroll as in the mockup', async ({
  page,
  context,
}) => {
  await openProject(page)
  const mockup = await context.newPage()
  for (const progress of [0.03, 0.12, 0.2, 0.37, 0.55, 0.7, 0.86, 0.97]) {
    await scrollToProgress(page, progress)
    await waitForStillness(page)
    await openMovingMockupFrame(mockup, 'ProgettoView', progress, PROPS)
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
  await openProject(page)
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
  await openMovingMockupFrame(mockup, 'ProgettoView', progress, {
    ...PROPS,
    state: { ...pointer, yaw: 27, pitch: 10, used: true, drag: true },
  })
  expect((await readBlockPose(page)).cube.matrix).toEqual(
    (await readBlockPose(mockup)).cube.matrix,
  )

  await page.mouse.up()
  await waitForStillness(page)
  // 27° past the first face: it goes back to it (`pUp`).
  await openMovingMockupFrame(mockup, 'ProgettoView', progress, {
    ...PROPS,
    state: { ...pointer, yaw: 0, pitch: 0, used: true },
  })
  expect((await readBlockPose(page)).cube.matrix).toEqual(
    (await readBlockPose(mockup)).cube.matrix,
  )
})
