import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { toFieldLabel } from '../../shared/i18n/to-field-label'

const FINDING_COPY: Readonly<Record<string, string>> =
  CMS_MESSAGES.checks.findings

/** A publish rule's finding, worded for the owner. */
export function toFindingText(rule: string): string {
  return FINDING_COPY[rule] ?? CMS_MESSAGES.checks.otherFinding(rule)
}

/** Where it is: the field and the locale, never the offending text. */
export function toFindingPlace(finding: {
  /** A redirect names itself by its address: its field is only a position. */
  address?: string
  field: string
  locale: keyof typeof CMS_PUBLISHING_MESSAGES.localeNames | null
}): string {
  if (finding.address !== undefined) {
    return `«${finding.address}»`
  }
  return CMS_MESSAGES.checks.findingWhere(
    toFieldLabel(finding.field),
    finding.locale === null
      ? CMS_PUBLISHING_MESSAGES.sharedFields
      : CMS_PUBLISHING_MESSAGES.localeNames[finding.locale],
  )
}
