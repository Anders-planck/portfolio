import { Banner } from '@astryxdesign/core/Banner'
import { List, ListItem } from '@astryxdesign/core/List'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import { projectChecksQueryOptions } from '../../entities/project/project-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor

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
  if (checks.data.length === 0) {
    return <Banner status="success" title={EDITOR_COPY.checksPassed} />
  }
  return (
    <List density="compact">
      {checks.data.map((finding, position) => (
        <ListItem
          // Findings are recomputed on every save; their order is stable.
          key={position}
          startContent={
            <StatusDot
              variant={finding.severity === 'block' ? 'error' : 'warning'}
              label={EDITOR_COPY.severities[finding.severity]}
            />
          }
          label={
            EDITOR_COPY.findings[finding.rule] ??
            EDITOR_COPY.otherFinding(finding.rule)
          }
          description={
            <Text type="supporting" color="secondary">
              {EDITOR_COPY.findingWhere(
                EDITOR_COPY.findingFields[finding.field] ?? finding.field,
                finding.locale === null
                  ? EDITOR_COPY.sharedField
                  : CMS_MESSAGES.locale.names[finding.locale],
              )}
            </Text>
          }
        />
      ))}
    </List>
  )
}
