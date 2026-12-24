import { useQuery } from '@tanstack/react-query'

import { profileFindingsQueryOptions } from '../../entities/profile/profile-draft'
import { DraftChecks } from '../../entities/release/draft-checks'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsMark } from '../../shared/ui/cms/cms-mark'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'

const PROFILE_COPY = CMS_MESSAGES.profile
const FIELD_LABELS: Readonly<Record<string, string>> = {
  ...PROFILE_COPY.fields,
  percorsoTitle: CMS_PERCORSO_MESSAGES.header.fields.percorsoTitle,
  ...PROFILE_COPY.findingFields,
}

/** `skills.frontend` is labelled as Frontend, `links.0.href` as the links. */
function toProfileFieldLabel(field: string) {
  const [head = field, nested] = field.split('.')
  const labelKey = head === 'skills' && nested !== undefined ? nested : head
  return FIELD_LABELS[labelKey] ?? field
}

/**
 * The Profile draft's publish checks, live from the server after each save:
 * a row that says how many, and the list in the panel.
 */
export function ProfileChecksSection({
  isOpen,
  onOpen,
  onClose,
}: {
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
}) {
  const findings = useQuery(profileFindingsQueryOptions())

  if (findings.isError) {
    return <CmsNotice tone="err">{PROFILE_COPY.checksFailed}</CmsNotice>
  }
  const blocks =
    findings.data?.filter(({ severity }) => severity === 'block').length ?? 0
  const warnings = (findings.data?.length ?? 0) - blocks
  return (
    <>
      <CmsList label={PROFILE_COPY.checksSection}>
        <CmsRow
          lead={
            <CmsMark
              mark={
                findings.data === undefined ? (
                  ''
                ) : blocks + warnings === 0 ? (
                  <CmsIcon name="check" size="md" />
                ) : (
                  <CmsToneIcon tone={blocks > 0 ? 'block' : 'warn'} />
                )
              }
            />
          }
          title={PROFILE_COPY.checksSection}
          description={
            findings.data === undefined
              ? PROFILE_COPY.checksLoading
              : PROFILE_COPY.checksSummary(warnings, blocks)
          }
          isSelected={isOpen}
          onClick={onOpen}
        />
      </CmsList>
      {isOpen && (
        <CmsPanel
          isOpen
          itemKey="checks"
          title={PROFILE_COPY.checksSection}
          onClose={onClose}
        >
          {findings.data === undefined ? null : (
            <DraftChecks
              findings={findings.data}
              passedLabel={PROFILE_COPY.checksPassed}
              toFieldLabel={toProfileFieldLabel}
            />
          )}
        </CmsPanel>
      )}
    </>
  )
}
