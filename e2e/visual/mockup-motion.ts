import type { Page } from '@playwright/test'

import { openMockupFrame } from './mockup-page'

/** A frame of a mockup with its motion left on (frames are opened still). */
export async function openMovingMockupFrame(
  page: Page,
  name: string,
  progress: number,
  frame: Parameters<typeof openMockupFrame>[3] = {},
) {
  await openMockupFrame(page, name, progress, frame)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    for (const style of document.querySelectorAll('style')) {
      if (style.textContent.includes('animation: none !important')) {
        style.remove()
      }
    }
  })
}

/** The entrances playing on screen: what arrives, how and how late. */
export function readEntrances(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .flatMap((element) => {
        const style = getComputedStyle(element)
        const box = element.getBoundingClientRect()
        const isShown = element.checkVisibility({ opacityProperty: false })
        // A mockup's portrait is a component its frame does not render.
        return style.animationName === 'none' ||
          box.width === 0 ||
          !isShown ||
          element.closest('[data-ritratto]') !== null
          ? []
          : [
              // The text on screen: what a hidden part says does not arrive.
              `${(element instanceof HTMLElement ? element.innerText : element.textContent).replaceAll(/\s+/g, '').slice(0, 24)} · ${style.animationName} ${style.animationDuration} ${style.animationDelay} ${style.animationTimingFunction}`,
            ]
      })
      .sort(),
  )
}

/**
 * Where the 3D Block is: the matrix of the box that turns and of the stage
 * that carries it, with how each moves between two places.
 */
export function readBlockPose(page: Page) {
  return page.evaluate(() => {
    const cube = [...document.querySelectorAll('body *')].find((element) => {
      const style = getComputedStyle(element)
      return (
        style.transformStyle === 'preserve-3d' &&
        style.transform.startsWith('matrix3d')
      )
    })
    let stage = cube?.parentElement ?? null
    while (stage !== null && getComputedStyle(stage).transform === 'none') {
      stage = stage.parentElement
    }
    const read = (element: Element | null | undefined) => {
      if (element === null || element === undefined) {
        return { matrix: [], transition: '' }
      }
      const style = getComputedStyle(element)
      return {
        matrix: (style.transform.match(/-?[\d.e+-]+(?=[,)])/g) ?? []).map(
          (value) => Math.round(Number(value) * 100) / 100,
        ),
        // The first of each list is the transform's.
        transition: `${style.transitionDuration.split(',')[0] ?? ''} ${style.transitionTimingFunction.split(/,(?![^(]*\))/)[0] ?? ''}`,
      }
    }
    return { cube: read(cube), stage: read(stage) }
  })
}
