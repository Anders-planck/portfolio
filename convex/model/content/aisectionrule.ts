import type { Locale } from './locales'
import type { Snapshot } from './snapshot'

/** The AI section of one locale of a project (`projectContent`, spec). */
export interface AiSection {
  locale: Locale
  /** How AI works in the product. */
  aiProduct: string
  /** How AI was used to build it. */
  aiDev: string
}

/**
 * The project-AI-section rule (configurable in Regole, blocks by default):
 * the Italian copy of a project fills both parts of its AI section. A
 * translation written in part is never blocked: what it lacks falls back to
 * Italian, and the translation rule warns. Profile and notes have no AI
 * section; a project has one per locale.
 * Same finding shape as `rules.ts`, without importing it (see
 * `numeralrule.ts`).
 */
export function projectAiSectionRule(snapshot: Snapshot) {
  const sections = toAiSectionsFromSnapshot(snapshot)
  return sections === null ? [] : findMissingAiSections(sections)
}

export function findMissingAiSections(sections: readonly AiSection[]) {
  return sections
    .filter((section) => section.locale === 'it')
    .flatMap((section) =>
      (['aiProduct', 'aiDev'] as const)
        .filter((field) => section[field].trim() === '')
        .map((field) => ({
          rule: 'project-ai-section' as const,
          severity: 'block' as const,
          field,
          locale: section.locale,
          message: 'The AI section is empty',
        })),
    )
}

/** Null for a collection that has no AI section. */
function toAiSectionsFromSnapshot(snapshot: Snapshot): AiSection[] | null {
  switch (snapshot.collection) {
    case 'profile':
    case 'note':
    case 'page':
    case 'scene':
    case 'milestone':
    case 'appearance':
    case 'siteSettings':
      return null
    case 'project':
      return snapshot.content.map(({ locale, aiProduct, aiDev }) => ({
        locale,
        aiProduct,
        aiDev,
      }))
  }
}
