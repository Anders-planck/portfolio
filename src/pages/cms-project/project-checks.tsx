import { Banner } from '@astryxdesign/core/Banner'
import { useQuery } from '@tanstack/react-query'

import { projectChecksQueryOptions } from '../../entities/project/project-draft'
import { DraftChecks } from '../../entities/release/draft-checks'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor

function toProjectFieldLabel(field: string) {
  return EDITOR_COPY.findingFields[field] ?? field
}

/**
 * The publish rules on the project's draft now (the same code publish
 * runs), worded for the owner: what blocks the publish and what only warns.
 */
export function ProjectChecks({ projectKey }: { projectKey: string }) {
  const checks = useQuery(projectChecksQueryOptions(projectKey))
  if (checks.isError) {
    return <Banner status="error" title={EDITOR_COPY.checksFailed} />
  }
  if (!checks.isSuccess) {
    return null
  }
  return (
    <DraftChecks
      findings={checks.data}
      passedLabel={EDITOR_COPY.checksPassed}
      toFieldLabel={toProjectFieldLabel}
    />
  )
}
