/** How a part of a chapter's text arrives: after the heading, fading in. */
export const FADE_CLASSES =
  'immersive:group-data-[active=true]:animate-fade linear:motion-safe:animate-fade'

/**
 * Each list entry comes up a beat after the one before (mockup Home): the
 * checks 90 ms apart, the steps of the timeline 110 ms apart.
 */
const ENTRY_DELAY_CLASSES = {
  faces: [
    'entrance-delay-180',
    'entrance-delay-270',
    'entrance-delay-360',
    'entrance-delay-450',
    'entrance-delay-540',
  ],
  points: [
    'entrance-delay-180',
    'entrance-delay-270',
    'entrance-delay-360',
    'entrance-delay-450',
    'entrance-delay-540',
  ],
  milestones: [
    'entrance-delay-180',
    'entrance-delay-290',
    'entrance-delay-400',
    'entrance-delay-510',
    'entrance-delay-620',
  ],
} as const

export const ENTRY_UP_CLASSES =
  'immersive:group-data-[active=true]:animate-up linear:motion-safe:animate-up'

export function toEntryDelayClass(
  list: keyof typeof ENTRY_DELAY_CLASSES,
  entryIndex: number,
) {
  const classes = ENTRY_DELAY_CLASSES[list]
  return classes[Math.min(entryIndex, classes.length - 1)] ?? ''
}
