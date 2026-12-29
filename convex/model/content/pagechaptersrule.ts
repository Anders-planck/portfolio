import type { Snapshot } from './snapshot'

/**
 * A page goes out only with a chapter to show: the site's scene needs one
 * (`to-scene-frame.ts`), and an empty page is what restoring its initial
 * version leaves. Structural, so it always blocks (not in Regole), as
 * `chaptertitlerule.ts`.
 */
export function pageChaptersRule(snapshot: Snapshot) {
  if (
    snapshot.collection !== 'page' ||
    snapshot.fields.chapters.some(({ isVisible }) => isVisible)
  ) {
    return []
  }
  return [
    {
      rule: 'page-chapters' as const,
      severity: 'block' as const,
      field: 'chapters',
      locale: null,
      message: 'The page has no visible chapter',
    },
  ]
}
