import type { Page } from '@playwright/test'

import type { Box } from './fidelity'

/**
 * Compares two PNGs in a canvas of the browser (no dependency). A pixel is
 * off when a channel differs by more than `tolerance`; the ink ratio first
 * removes the palette (each pixel becomes its distance from the image's own
 * background), so a light and a dark rendering of the same layout compare on
 * shape alone, and anything outside the smaller image counts as off. Masked
 * boxes (the owner's data) are left out of every count. The steps keep their
 * state on `window.fidelity` so each browser call stays small.
 */

interface Pixels {
  image: HTMLImageElement
  data: Uint8ClampedArray
}

interface State {
  width: number
  height: number
  first: Pixels
  second: Pixels
  diff: ImageData
}

export interface Diff {
  /** Share of pixels, outside the masks, off by more than the tolerance. */
  ratio: number
  /** Same, as ink: the palette removed, the shape and size kept. */
  inkRatio: number
  diffPng: Buffer
  pairPng: Buffer
}

export interface DiffInput {
  before: Buffer
  after: Buffer
  masks: Box[]
  tolerance: number
}

/** Decodes both PNGs into pixel arrays of the larger size. */
function loadPair(page: Page, before: Buffer, after: Buffer) {
  return page.evaluate(
    async ({ first, second }) => {
      const load = (data: string) =>
        new Promise<HTMLImageElement>((done, fail) => {
          const image = new Image()
          image.onload = () => {
            done(image)
          }
          image.onerror = fail
          image.src = `data:image/png;base64,${data}`
        })
      const [one, two] = await Promise.all([load(first), load(second)])
      const width = Math.max(one.width, two.width)
      const height = Math.max(one.height, two.height)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (context === null) {
        throw new Error('no 2d context')
      }
      const read = (image: HTMLImageElement) => {
        context.fillStyle = '#ff00ff'
        context.fillRect(0, 0, width, height)
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, width, height).data
      }
      const state = {
        width,
        height,
        first: { image: one, data: read(one) },
        second: { image: two, data: read(two) },
        diff: new ImageData(width, height),
      }
      Reflect.set(window, 'fidelity', state)
    },
    { first: before.toString('base64'), second: after.toString('base64') },
  )
}

/** Counts the pixels that differ, and paints them into the diff image. */
function comparePixels(page: Page, masks: Box[], tolerance: number) {
  return page.evaluate(
    ({ boxes, limit }) => {
      const state = Reflect.get(window, 'fidelity') as State
      const { width, height, first, second, diff } = state
      const isMasked = (column: number, row: number) =>
        boxes.some(
          (box) =>
            column >= box.left &&
            column < box.left + box.width &&
            row >= box.top &&
            row < box.top + box.height,
        )
      const luminance = (data: Uint8ClampedArray, at: number) =>
        0.2126 * (data[at] ?? 0) +
        0.7152 * (data[at + 1] ?? 0) +
        0.0722 * (data[at + 2] ?? 0)
      // The card's own background: just inside its top edge, in the middle.
      const backgroundAt = (pixels: Pixels) =>
        luminance(
          pixels.data,
          (2 * width + Math.floor(pixels.image.width / 2)) * 4,
        )
      const backgrounds = [backgroundAt(first), backgroundAt(second)]
      const isOutside = (column: number, row: number) =>
        column >= Math.min(first.image.width, second.image.width) ||
        row >= Math.min(first.image.height, second.image.height)
      const isChannelOff = (at: number) =>
        [0, 1, 2].some(
          (channel) =>
            Math.abs(
              (first.data[at + channel] ?? 0) -
                (second.data[at + channel] ?? 0),
            ) > limit,
        )
      const counts = { all: 0, off: 0, inkOff: 0 }
      for (let row = 0; row < height; row += 1) {
        for (let column = 0; column < width; column += 1) {
          const at = (row * width + column) * 4
          diff.data[at + 3] = 255
          if (isMasked(column, row)) {
            diff.data[at + 2] = 255
            continue
          }
          counts.all += 1
          const inkFirst = Math.abs(
            luminance(first.data, at) - (backgrounds[0] ?? 0),
          )
          const inkSecond = Math.abs(
            luminance(second.data, at) - (backgrounds[1] ?? 0),
          )
          const isInkOff =
            isOutside(column, row) || Math.abs(inkFirst - inkSecond) > limit * 2
          counts.off += isChannelOff(at) ? 1 : 0
          counts.inkOff += isInkOff ? 1 : 0
          const grey = Math.round(255 - Math.min(inkSecond, 255) * 0.35)
          diff.data[at] = isInkOff ? 255 : grey
          diff.data[at + 1] = isInkOff ? 0 : grey
          diff.data[at + 2] = isInkOff ? 0 : grey
        }
      }
      return {
        ratio: counts.off / counts.all,
        inkRatio: counts.inkOff / counts.all,
      }
    },
    { boxes: masks, limit: tolerance },
  )
}

/** The diff image and the two images side by side, as PNG data. */
function exportImages(page: Page) {
  return page.evaluate(() => {
    const state = Reflect.get(window, 'fidelity') as State
    const { width, height, first, second, diff } = state
    const toPng = (canvas: HTMLCanvasElement) =>
      canvas.toDataURL('image/png').split(',')[1] ?? ''
    const draw = (
      canvasWidth: number,
      paint: (c: CanvasRenderingContext2D) => void,
    ) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvasWidth
      canvas.height = height
      const context = canvas.getContext('2d')
      if (context === null) {
        throw new Error('no 2d context')
      }
      paint(context)
      return toPng(canvas)
    }
    return {
      diff: draw(width, (context) => {
        context.putImageData(diff, 0, 0)
      }),
      pair: draw(first.image.width + second.image.width + 16, (context) => {
        context.fillStyle = '#888888'
        context.fillRect(
          0,
          0,
          first.image.width + second.image.width + 16,
          height,
        )
        context.drawImage(first.image, 0, 0)
        context.drawImage(second.image, first.image.width + 16, 0)
      }),
    }
  })
}

/** Compares `before` (the mockup) with `after` (the live screen). */
export async function diffImages(page: Page, input: DiffInput): Promise<Diff> {
  await loadPair(page, input.before, input.after)
  const counts = await comparePixels(page, input.masks, input.tolerance)
  const images = await exportImages(page)
  return {
    ...counts,
    diffPng: Buffer.from(images.diff, 'base64'),
    pairPng: Buffer.from(images.pair, 'base64'),
  }
}
