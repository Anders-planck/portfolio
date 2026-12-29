import { expect, type Page, test } from '@playwright/test'

import { findBlock, findChapterIndex, WIDE } from './immersive-stage.fixture'
import { FREEZE_MOTION_CSS } from './visual/mockup-page'

// On a window 1280px wide the Block's faces reached the chapter index's
// entries (Home's Percorso chapter: «Mobile nativo» over «Percorso»). Along
// the whole page, outside Lavori, where the index fades, they keep apart.
const MIN_GAP_PX = 12
const SCROLL_STEP_PX = 40
/** Smaller painted boxes in the Block are the words and lines on a face. */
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

for (const path of ['/', '/percorso']) {
  for (const viewport of [WIDE, { width: 1280, height: 800 }]) {
    test(`${path} at ${String(viewport.width)}×${String(viewport.height)}: the Block keeps ${String(MIN_GAP_PX)}px from the chapter index`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      await page.goto(path)
      await expect(findBlock(page)).toBeVisible()
      await page.addStyleTag({ content: FREEZE_MOTION_CSS })
      const closest = await readClosestApproach(page)
      expect(closest.measuredEntries).toBeGreaterThan(0)
      expect(closest.measuredFaces).toBeGreaterThan(0)
      expect(closest.gap, JSON.stringify(closest)).toBeGreaterThanOrEqual(
        MIN_GAP_PX,
      )
    })
  }
}
