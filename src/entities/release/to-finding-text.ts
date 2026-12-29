import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { toFieldLabel } from '../../shared/i18n/to-field-label'

const FINDING_COPY: Readonly<Record<string, string>> =
  CMS_MESSAGES.checks.findings

/** A publish rule's finding, worded for the owner. */
export function toFindingText(rule: string): string {
  return FINDING_COPY[rule] ?? CMS_MESSAGES.checks.otherFinding(rule)
}

interface FindingAt {
  /** A redirect names itself by its address: its field is only a position. */
  address?: string
  field: string
  locale: keyof typeof CMS_PUBLISHING_MESSAGES.localeNames | null
}

const toLocaleName = (locale: FindingAt['locale']) =>
  locale === null
    ? CMS_PUBLISHING_MESSAGES.sharedFields
    : CMS_PUBLISHING_MESSAGES.localeNames[locale]

/** Where it is: the field and the locale, never the offending text. */
export function toFindingPlace(finding: FindingAt): string {
  if (finding.address !== undefined) {
    return `«${finding.address}»`
  }
  return CMS_MESSAGES.checks.findingWhere(
    toFieldLabel(finding.field),
    toLocaleName(finding.locale),
  )
}

/**
 * A finding as one sentence: its words, then where. What is missing is
 * followed by its place («Manca il titolo · italiano.»); a title's is only
 * its language.
 */
export function toFindingSentence(finding: FindingAt & { rule: string }) {
  const text = toFindingText(finding.rule)
  switch (finding.rule) {
    case 'project-title':
    case 'project-problem-title':
    case 'note-title':
    case 'note-summary':
      return `${text} · ${toLocaleName(finding.locale)}.`
    case 'profile-text':
    case 'chapter-title':
      return `${text} · ${toFindingPlace(finding)}.`
    case 'page-chapters':
      return text
    default:
      return `${text} ${toFindingPlace(finding)}.`
  }
}
