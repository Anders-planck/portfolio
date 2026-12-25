import type { Snapshot } from './snapshot'

const isBlank = (text: string | undefined) => (text ?? '').trim() === ''

/**
 * A project needs its title and its problem's title in Italian, the source
 * language: a project just created has no copy at all, and published it
 * would be a page and a slab with no name, and a first chapter with no
 * heading. Structural, so it always blocks (not in Regole), as a note's
 * title does. Italian only: in the other languages these titles follow the
 * translation rules like any other text. Same finding shape as `rules.ts`,
 * without importing it (see `numeralrule.ts`).
 */
export function projectTitleRule(snapshot: Snapshot) {
  if (snapshot.collection !== 'project') {
    return []
  }
  const italian = snapshot.content.find(({ locale }) => locale === 'it')
  return [
    ...(isBlank(italian?.title)
      ? [
          {
            rule: 'project-title' as const,
            severity: 'block' as const,
            field: 'title',
            locale: 'it' as const,
            message: 'A project needs its title in Italian',
          },
        ]
      : []),
    // A project with no copy at all is said once, by its missing title.
    ...(italian !== undefined && isBlank(italian.problemTitle)
      ? [
          {
            rule: 'project-problem-title' as const,
            severity: 'block' as const,
            field: 'problemTitle',
            locale: 'it' as const,
            message: 'A project needs its problem title in Italian',
          },
        ]
      : []),
  ]
}
