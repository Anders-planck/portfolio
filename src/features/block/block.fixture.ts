import type { BlockFaces, BlockSlab } from './block-face'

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

export const TEST_SLABS: readonly BlockSlab[] = [
  {
    key: 'atlas',
    href: '/lavori/atlas',
    title: 'Atlas',
    line: 'Mappe',
    year: 2021,
    colorToken: 'blue',
  },
  {
    key: 'borea',
    href: '/lavori/borea',
    title: 'Borea',
    line: 'Vento',
    year: 2022,
    colorToken: 'accent',
  },
]
