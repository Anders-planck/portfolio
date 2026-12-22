import type { Page } from '@playwright/test'

/** A part of the frame no pixel is compared in, in CSS pixels. */
export interface MaskedArea {
  left: number
  top: number
  width: number
  height: number
}

export interface PixelDiff {
  /** The share (0–1) of the compared pixels that differ. */
  ratio: number
  /** The differing pixels in red over the dimmed mockup (a PNG). */
  image: Buffer
  /**
   * Where the differing pixels are, as "left,top×count" of each 32px cell
   * holding any: what a CI log says when its images are not at hand.
   */
  where: string
}

/**
 * How far apart two channels may be (0–255) before a pixel counts as
 * different. Measured on Home: at 0 text antialiasing alone differs on
 * 0.014-0.017% of the frame, from 2 up on 0.001% at most. A surface must not
 * pass: #f1f1f1 is 14 away from white.
 */
const CHANNEL_TOLERANCE = 4

/**
 * Compares two screenshots of the same size pixel by pixel, in a scratch
 * page (a canvas does the decoding; no image library is needed). Masked
 * areas are painted over in both before the comparison and do not count.
 */
export async function diffScreenshots(
  scratchPage: Page,
  expected: Buffer,
  actual: Buffer,
  maskedAreas: readonly MaskedArea[],
): Promise<PixelDiff> {
  await scratchPage.goto('about:blank')
  const result = await scratchPage.evaluate(
    async ({ expectedBase64, actualBase64, masks, tolerance }) => {
      const load = async (base64: string) => {
        const image = new Image()
        image.src = `data:image/png;base64,${base64}`
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (context === null) {
          throw new Error('no 2d canvas')
        }
        context.drawImage(image, 0, 0)
        masks.forEach((mask) => {
          context.fillStyle = '#ff00ff'
          context.fillRect(mask.left, mask.top, mask.width, mask.height)
        })
        return context.getImageData(0, 0, image.width, image.height)
      }
      const [first, second] = await Promise.all([
        load(expectedBase64),
        load(actualBase64),
      ])
      const output = new ImageData(first.width, first.height)
      let differing = 0
      const cells = new Map<string, number>()
      for (let offset = 0; offset < first.data.length; offset += 4) {
        const isDifferent = [0, 1, 2].some(
          (channel) =>
            Math.abs(
              (first.data[offset + channel] ?? 0) -
                (second.data[offset + channel] ?? 0),
            ) > tolerance,
        )
        const grey = Math.round(
          (((first.data[offset] ?? 0) +
            (first.data[offset + 1] ?? 0) +
            (first.data[offset + 2] ?? 0)) /
            3) *
            0.3 +
            178,
        )
        output.data[offset] = isDifferent ? 220 : grey
        output.data[offset + 1] = isDifferent ? 30 : grey
        output.data[offset + 2] = isDifferent ? 30 : grey
        output.data[offset + 3] = 255
        if (isDifferent) {
          differing += 1
          const pixel = offset / 4
          const left = Math.floor((pixel % first.width) / 32) * 32
          const top = Math.floor(pixel / first.width / 32) * 32
          const cell = `${String(left)},${String(top)}`
          cells.set(cell, (cells.get(cell) ?? 0) + 1)
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = output.width
      canvas.height = output.height
      canvas.getContext('2d')?.putImageData(output, 0, 0)
      return {
        ratio: differing / (first.width * first.height),
        dataUrl: canvas.toDataURL('image/png'),
        where: [...cells]
          .slice(0, 40)
          .map(([cell, count]) => `${cell}×${String(count)}`)
          .join(' '),
      }
    },
    {
      expectedBase64: expected.toString('base64'),
      actualBase64: actual.toString('base64'),
      masks: [...maskedAreas],
      tolerance: CHANNEL_TOLERANCE,
    },
  )
  return {
    ratio: result.ratio,
    image: Buffer.from(result.dataUrl.split(',')[1] ?? '', 'base64'),
    where: result.where,
  }
}
