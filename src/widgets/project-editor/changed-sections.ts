import type { ProjectSectionId } from './to-project-sections'

/** The section each field of a project is edited in. */
const SECTION_FIELDS = {
  card: [
    'title',
    'subtitle',
    'kind',
    'stage',
    'startedOn',
    'endedOn',
    'organization',
    'visibility',
    'isHidden',
    'links',
    'whenText',
  ],
  stats: ['stats', 'sourceText'],
  problem: ['problemTitle', 'problem'],
  architecture: ['architecture', 'architectureNote', 'lastStepColorToken'],
  ai: ['aiDev', 'aiProduct', 'aiShare', 'aiShareLabel'],
  limits: ['limits', 'learned'],
  slab: ['colorToken', 'tagColorToken', 'line', 'proof'],
  seo: ['seoTitle', 'seoDescription', 'seoSlug'],
} satisfies Partial<Record<ProjectSectionId, readonly string[]>>

/**
 * The sections holding one of the changed field paths (`links.repo`,
 * `stats.0.label`), as `publishing.getPendingChanges` names them.
 */
export function toChangedSections(
  changedFields: readonly string[],
): ReadonlySet<string> {
  const names = new Set(changedFields.map((path) => path.split('.')[0]))
  return new Set(
    Object.entries(SECTION_FIELDS)
      .filter(([, fields]) => fields.some((field) => names.has(field)))
      .map(([id]) => id),
  )
}
