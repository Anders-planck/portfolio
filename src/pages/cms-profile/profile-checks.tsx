import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import { profileFindingsQueryOptions } from '../../entities/profile/profile-draft'
import { DraftChecks } from '../../entities/release/draft-checks'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'

const PROFILE_COPY = CMS_MESSAGES.profile
const FIELD_LABELS: Readonly<Record<string, string>> = {
  ...PROFILE_COPY.fields,
  ...PROFILE_COPY.findingFields,
}

/** `skills.frontend` is labelled as Frontend, `links.0.href` as the links. */
function toProfileFieldLabel(field: string) {
  const [head = field, nested] = field.split('.')
  const labelKey = head === 'skills' && nested !== undefined ? nested : head
  return FIELD_LABELS[labelKey] ?? field
}

/** The Profile draft's publish checks, live from the server after each save. */
export function ProfileChecks() {
  const findings = useQuery(profileFindingsQueryOptions())

  if (findings.isError) {
    return <Banner status="error" title={PROFILE_COPY.checksFailed} />
  }
  if (findings.isPending) {
    return (
      <Text type="body" role="status">
        {PROFILE_COPY.checksLoading}
      </Text>
    )
  }
  return (
    <DraftChecks
      findings={findings.data}
      passedLabel={PROFILE_COPY.checksPassed}
      toFieldLabel={toProfileFieldLabel}
    />
  )
}
