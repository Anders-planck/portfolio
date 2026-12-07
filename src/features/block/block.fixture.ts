import type { BlockFaces } from './block-face'

export const TEST_FACES: BlockFaces = [
  { key: 'north', label: 'Nord', detail: 'n', colorToken: 'surface' },
  { key: 'east', label: 'Est', detail: 'e', colorToken: 'blue' },
  { key: 'south', label: 'Sud', detail: 's', colorToken: 'accent' },
  { key: 'west', label: 'Ovest', detail: 'o', colorToken: 'orange' },
]

/** Runs the animation frames queued so far. */
export async function waitForFrames(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve()
      })
    })
  })
}
