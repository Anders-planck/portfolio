import type { ProjectFinding } from '../../entities/project/project-draft'
import type { Locale } from '../../shared/i18n/locale'
import type { ProjectSectionId } from './to-project-sections'

/** The fields that say their block under them, and the section that holds each. */
export const MARKED_FIELD_SECTIONS: Readonly<Record<string, ProjectSectionId>> =
  {
    problemTitle: 'problem',
    problem: 'problem',
    'links.repo': 'card',
    'links.npm': 'card',
    'links.live': 'card',
    'endedOn.year': 'card',
    seoSlug: 'seo',
  }

/**
 * A block the editor says under its field: in the locale being edited, or on
 * a field every locale shares (a link).
 */
export const isMarkedFinding = (finding: ProjectFinding, locale: Locale) =>
  finding.severity === 'block' &&
  (finding.locale === locale || finding.locale === null) &&
  finding.field in MARKED_FIELD_SECTIONS
