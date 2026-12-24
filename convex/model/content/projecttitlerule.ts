import type { Snapshot } from './snapshot'

/**
 * A project needs its title in Italian, the source language: a project just
 * created has no copy at all, and published it would be a page and a slab
 * with no name. Structural, so it always blocks (not in Regole), as a note's
 * title does. Same finding shape as `rules.ts`, without importing it (see
 * `numeralrule.ts`).
 */
export function projectTitleRule(snapshot: Snapshot) {
  if (snapshot.collection !== 'project') {
    return []
  }
  const italian = snapshot.content.find(({ locale }) => locale === 'it')
  return (italian?.title ?? '').trim() === ''
    ? [
        {
          rule: 'project-title' as const,
          severity: 'block' as const,
          field: 'title',
          locale: 'it' as const,
          message: 'A project needs its title in Italian',
        },
      ]
    : []
}
