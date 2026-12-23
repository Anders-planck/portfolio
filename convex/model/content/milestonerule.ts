import { pickMilestoneContentFields, toMilestoneFields } from './milestone'
import type { RuleContext } from './rulecontext'
import type { Snapshot } from './snapshot'

/**
 * A step needs its role and the short name on its Block face in Italian, the
 * source language (PLAN: copy is Italian first): without them Percorso would
 * show a blank chapter and an unlabelled face. Structural, so it always
 * blocks (not in Regole). Same finding shape as `rules.ts`, without
 * importing it (see `numeralrule.ts`).
 */
export function milestoneNameRule(snapshot: Snapshot) {
  if (snapshot.collection !== 'milestone') {
    return []
  }
  const italian = snapshot.content.find(({ locale }) => locale === 'it')
  const copy =
    italian === undefined ? null : pickMilestoneContentFields(italian)
  return (['title', 'faceLabel'] as const)
    .filter((field) => (copy?.[field] ?? '').trim() === '')
    .map((field) => ({
      rule: 'milestone-name' as const,
      severity: 'block' as const,
      field,
      locale: 'it' as const,
      message:
        field === 'title'
          ? 'A step needs its role in Italian'
          : 'A step needs its short name in Italian',
    }))
}

/**
 * Two live steps on one face leave a face of the Block that stands for two
 * steps and another for none. It is a warning, not a block: moving steps
 * between faces passes through that state, and a pair published together
 * never has it. `context.milestoneFaces` holds the faces as live after the
 * publish.
 */
export function milestoneFaceRule(snapshot: Snapshot, context: RuleContext) {
  if (snapshot.collection !== 'milestone') {
    return []
  }
  const { faceNumber } = toMilestoneFields(snapshot.fields)
  const shared = [...context.milestoneFaces].some(
    ([key, face]) => key !== snapshot.key && face === faceNumber,
  )
  return shared
    ? [
        {
          rule: 'milestone-face' as const,
          severity: 'warn' as const,
          field: 'faceNumber',
          locale: null,
          message: 'Another live step is on this face of the Block',
        },
      ]
    : []
}
