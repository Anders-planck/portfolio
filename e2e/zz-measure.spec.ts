import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import { findBlock, findChapterIndex } from './immersive-stage.fixture'
import { FREEZE_MOTION_CSS } from './visual/mockup-page'

const SCROLL_STEP_PX = 40
const FACE_MIN_AREA_PX = 4000

/** The closest an index entry comes to the Block, with where it happened. */
async function readClosestApproach(page: Page) {
  return findChapterIndex(page)
    .getByRole('button')
    .evaluateAll(
      async (buttons, { step, faceMinArea }) => {
        const nextFrame = () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                resolve()
              })
            })
          })
        const isPaintedFace = (part: Element) => {
          const { width, height } = part.getBoundingClientRect()
          return (
            width * height > faceMinArea &&
            getComputedStyle(part).backgroundColor !== 'rgba(0, 0, 0, 0)' &&
            part.checkVisibility({ opacityProperty: true })
          )
        }
        const parts = Array.from(document.querySelectorAll('[data-block] *'))
        const end = document.documentElement.scrollHeight - window.innerHeight
        let closest = { gap: Number.POSITIVE_INFINITY, chapter: '', top: 0 }
        let measuredFaces = 0
        for (let top = 0; top <= end; top += step) {
          window.scrollTo(0, top)
          await nextFrame()
          const chapter =
            document.querySelector('section[data-active="true"]')?.id ?? ''
          if (chapter === 'lavori') {
            continue
          }
          const faces = parts
            .filter(isPaintedFace)
            .map((part) => part.getBoundingClientRect())
          measuredFaces += faces.length
          for (const entry of buttons.map((button) =>
            button.getBoundingClientRect(),
          )) {
            for (const face of faces) {
              const gap = Math.max(
                entry.left - face.right,
                face.left - entry.right,
                entry.top - face.bottom,
                face.top - entry.bottom,
              )
              if (gap < closest.gap) {
                closest = { gap: Math.round(gap), chapter, top }
              }
            }
          }
        }
        return { ...closest, measuredEntries: buttons.length, measuredFaces }
      },
      {
        step: SCROLL_STEP_PX,
        faceMinArea: FACE_MIN_AREA_PX,
      },
    )
}

for (const path of ['/', '/en', '/fr', '/de']) {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1366, height: 640 }]) {
    test(`measure ${path} ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.goto(path)
      await expect(findBlock(page)).toBeVisible()
      await page.addStyleTag({ content: FREEZE_MOTION_CSS })
      const closest = await readClosestApproach(page)
      console.log('MEASURE', path, `${viewport.width}x${viewport.height}`, JSON.stringify(closest))
    })
  }
}
