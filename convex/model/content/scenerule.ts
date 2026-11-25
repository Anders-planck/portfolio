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
      rule: 'scene-faces',
      severity: 'block' as const,
      field: 'faces',
      locale: null,
      message: `The Block needs ${String(SCENE_FACE_COUNT)} faces`,
    },
  ]
}
