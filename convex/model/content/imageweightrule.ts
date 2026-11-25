import { findMediaReferences } from '../media/references'
import type { RuleContext } from './rulecontext'
import type { Snapshot } from './snapshot'

/**
 * Above this an image is heavy (mockup `cms-regole`: 300 KB). Variants are
 * resized on the fly, but the original is what a variant-less setup serves.
 */
export const HEAVY_IMAGE_BYTES = 300_000

/**
 * The image-weight rule (configurable in Regole, warns by default): each
 * image the document shows weighs at most `HEAVY_IMAGE_BYTES`. Same finding
 * shape as `rules.ts`, without importing it (see `numeralrule.ts`).
 */
export function imageWeightRule(snapshot: Snapshot, context: RuleContext) {
  return findMediaReferences(snapshot).flatMap(({ mediaId, field, locale }) => {
    const media = context.media.get(mediaId)
    if (media?.kind !== 'image' || media.bytes <= HEAVY_IMAGE_BYTES) {
      return []
    }
    return [
      {
        rule: 'image-weight',
        severity: 'warn' as const,
        field,
        locale,
        message: `"${media.fileName}" weighs over ${String(HEAVY_IMAGE_BYTES)} bytes`,
      },
    ]
  })
}
