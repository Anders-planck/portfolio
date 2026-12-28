import type { Snapshot } from './snapshot'

/**
 * Every chapter a page shows needs its title in Italian, the source
 * language: published empty, the chapter has no heading in any locale.
 * The hero is left out (its heading is the Profile's, which
 * `profiletextrule.ts` checks), and so is a hidden chapter, checked again
 * when it is shown. A translation may stay empty: the site falls back to
 * Italian. Structural, so it always blocks (not in Regole). Same finding
 * shape as `rules.ts`, without importing it (see `numeralrule.ts`).
 */
export function chapterTitleRule(snapshot: Snapshot) {
  if (snapshot.collection !== 'page') {
    return []
  }
  const italian = snapshot.content.find(({ locale }) => locale === 'it')
  return snapshot.fields.chapters
    .filter(({ isVisible, source }) => isVisible && source !== 'profile')
    .filter(({ key }) => {
      const copy = italian?.chapters.find(
        ({ chapterKey }) => chapterKey === key,
      )
      return (copy?.title ?? '').trim() === ''
    })
    .map(({ key }) => ({
      rule: 'chapter-title' as const,
      severity: 'block' as const,
      field: `chapters.${key}.title`,
      locale: 'it' as const,
      message: 'A shown chapter needs its title in Italian',
    }))
}
