import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'

const CHECKS_COPY = CMS_MESSAGES.checks
const FINDING_COPY: Readonly<Record<string, string>> = CHECKS_COPY.findings

export function projectFindingsQueryOptions(key: string) {
  return convexQueryOptions(api.content.getDraftFindings, {
    collection: 'project',
    key,
  })
}

/** The publish rules on one project's draft, as the panel's "Controlli". */
export function ProjectFindings({ projectKey }: { projectKey: string }) {
  const findings = useQuery(projectFindingsQueryOptions(projectKey))

  if (findings.isError) {
    return (
      <CmsNotice tone="err">{CMS_PROJECT_MESSAGES.list.checksFailed}</CmsNotice>
    )
  }
  if (findings.data === undefined) {
    return null
  }
  return (
    <VStack gap={2}>
      <Text type="body" size="sm" weight="semibold">
        {CMS_PROJECT_MESSAGES.list.columns.checks}
      </Text>
      <CmsList label={CMS_PROJECT_MESSAGES.list.columns.checks}>
        {findings.data.length === 0 && (
          <CmsRow
            lead={
              <HStack
                justify="center"
                align="center"
                className="bg-success-muted text-on-success-muted size-8 rounded-full"
              >
                <CmsIcon name="check" size="md" />
              </HStack>
            }
            title={CMS_PROJECT_MESSAGES.list.checksPassed}
          />
        )}
        {findings.data.map((finding, position) => (
          <CmsRow
            // Findings are recomputed on every save; their order is stable.
            key={position}
            lead={<CmsToneIcon tone={finding.severity} />}
            title={
              // Wraps: nothing else holds the whole sentence.
              <Text
                display="block"
                weight="semibold"
                className="whitespace-normal"
              >
                {FINDING_COPY[finding.rule] ??
                  CHECKS_COPY.otherFinding(finding.rule)}
              </Text>
            }
            description={
              finding.locale === null
                ? CHECKS_COPY.sharedField
                : CMS_MESSAGES.locale.names[finding.locale]
            }
          />
        ))}
      </CmsList>
    </VStack>
  )
}
