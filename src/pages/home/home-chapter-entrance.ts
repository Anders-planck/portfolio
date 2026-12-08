/** How a part of a chapter's text arrives: after the heading, fading in. */
export const FADE_CLASSES =
  'immersive:group-data-[active=true]:animate-fade immersive:group-data-[active=true]:delay-220'

/** Each list entry comes up a beat after the one before (mockup Home). */
const ENTRY_DELAY_CLASSES = [
  'delay-180',
  'delay-270',
  'delay-360',
  'delay-450',
  'delay-540',
] as const

export const ENTRY_UP_CLASSES = 'immersive:group-data-[active=true]:animate-up'

export function toEntryDelayClass(entryIndex: number) {
  return (
    ENTRY_DELAY_CLASSES[Math.min(entryIndex, ENTRY_DELAY_CLASSES.length - 1)] ??
    ''
  )
}
