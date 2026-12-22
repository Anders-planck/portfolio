import { IMMERSIVE_MEDIA_QUERY } from './immersive-media-query'

/** The element right after the arrival script (`arrival-script.tsx`). */
export const ARRIVAL_END_ID = 'arrival-end'

/**
 * Holds the first paint until the page is parsed past the arrival script: with
 * the stylesheets cached the browser would otherwise paint a half-arrived
 * scene, or the opening where the page lands on another chapter. Only where
 * the Stage is immersive; a browser without `rel="expect"` ignores it.
 */
const ARRIVAL_LINK = {
  rel: 'expect',
  href: `#${ARRIVAL_END_ID}`,
  blocking: 'render',
  media: IMMERSIVE_MEDIA_QUERY,
} as const

/** The head of a page with a Stage, and of no other: elsewhere nothing waits. */
export function withStageArrival<
  Head extends { meta: unknown; links?: readonly object[] },
>(head: Head) {
  return { ...head, links: [...(head.links ?? []), ARRIVAL_LINK] }
}
