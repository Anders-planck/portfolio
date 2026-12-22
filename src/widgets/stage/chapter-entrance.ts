/**
 * How the parts of a chapter arrive on Percorso and a project page (their
 * mockups): a fade at 200 ms, and list entries that come up one after the
 * other. Only the active chapter of an immersive Stage plays them.
 */
export const FADE_CLASSES =
  'immersive:group-data-[active=true]:animate-fade max-lg:motion-safe:animate-fade'

export const CHAPTER_FADE_CLASSES = `${FADE_CLASSES} entrance-delay-200`

const UP_DELAY_CLASSES = {
  stats: [
    'entrance-delay-200',
    'entrance-delay-280',
    'entrance-delay-360',
    'entrance-delay-440',
    'entrance-delay-520',
    'entrance-delay-600',
  ],
  architecture: [
    'entrance-delay-120',
    'entrance-delay-230',
    'entrance-delay-340',
    'entrance-delay-450',
    'entrance-delay-560',
    'entrance-delay-670',
  ],
  bullets: [
    'entrance-delay-220',
    'entrance-delay-320',
    'entrance-delay-420',
    'entrance-delay-520',
    'entrance-delay-620',
    'entrance-delay-720',
  ],
  skills: ['entrance-delay-200', 'entrance-delay-300', 'entrance-delay-400'],
  cards: ['entrance-delay-120', 'entrance-delay-220'],
} as const

/** The classes of the `entryIndex`-th entry of a list coming up. */
export function toUpClasses(
  list: keyof typeof UP_DELAY_CLASSES,
  entryIndex: number,
): string {
  const delays = UP_DELAY_CLASSES[list]
  return `immersive:group-data-[active=true]:animate-up max-lg:motion-safe:animate-up ${delays[Math.min(entryIndex, delays.length - 1)] ?? ''}`
}
