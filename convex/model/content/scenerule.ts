import type { RuleContext } from './rulecontext'
import { SCENE_FACE_COUNT } from './scene'
import type { Snapshot } from './snapshot'

/**
 * A scene publishes only with all four faces of the Block (GLOSSARY): a
 * scene saved only for its size or tilt has none yet, and Home could not
 * draw its Block. Same finding shape as `rules.ts`, without importing it
 * (see `numeralrule.ts`).
 */
export function sceneFacesRule(snapshot: Snapshot) {
  if (
    snapshot.collection !== 'scene' ||
    snapshot.fields.faces.length === SCENE_FACE_COUNT
  ) {
    return []
  }
  return [
    {
      rule: 'scene-faces' as const,
      severity: 'block' as const,
      field: 'faces',
      locale: null,
      message: `The Block needs ${String(SCENE_FACE_COUNT)} faces`,
    },
  ]
}

/**
 * A scene's motion is keyed by chapter, so every key must name a chapter of
 * the page it goes with: a renamed or removed chapter would otherwise hold
 * the Block still without a word (pure). A page that is not there yet has
 * nothing to check against.
 */
export function sceneMotionRule(snapshot: Snapshot, context: RuleContext) {
  if (snapshot.collection !== 'scene') {
    return []
  }
  const chapterKeys = context.pageChapterKeys.get(snapshot.key)
  if (chapterKeys === undefined) {
    return []
  }
  return snapshot.fields.chapterMotion
    .filter((motion) => !chapterKeys.has(motion.chapterKey))
    .map((motion) => ({
      rule: 'scene-motion-chapter' as const,
      severity: 'block' as const,
      field: `chapterMotion.${motion.chapterKey}`,
      locale: null,
      message: 'The page has no chapter for this motion',
    }))
}
