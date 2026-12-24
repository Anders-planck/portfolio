import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { api } from '../../../convex/_generated/api'
import { toFindingText } from '../../entities/release/to-finding-text'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_FINDING_LINES } from '../../shared/i18n/cms-finding-messages'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'

const CHECKS_COPY = CMS_MESSAGES.checks

/**
 * The rule's words as a sentence of their own: a title's are worded to have
 * their place after them, here on the line below.
 */
function toFindingLine(rule: string) {
  return CMS_FINDING_LINES[rule] ?? toFindingText(rule)
}

export function projectFindingsQueryOptions(key: string) {
  return convexQueryOptions(api.content.getDraftFindings, {
    collection: 'project',
    key,
  })
}

/** One finding: it says, it does not open. Lower than a `CmsRow`. */
function FindingRow({
  lead,
  children,
}: {
  lead: ReactNode
  children: ReactNode
}) {
  return (
    <HStack
      as="li"
      align="center"
      className="bg-surface gap-3.5 px-3.5 py-2.25"
    >
      {lead}
      <VStack>{children}</VStack>
    </HStack>
  )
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
          <FindingRow
            lead={
              <HStack
                justify="center"
                align="center"
                className="bg-success-muted text-on-success-muted size-8 rounded-full"
              >
                <CmsIcon name="success" size="md" />
              </HStack>
            }
          >
            <Text type="body">{CMS_PROJECT_MESSAGES.list.checksPassed}</Text>
          </FindingRow>
        )}
        {findings.data.map((finding, position) => (
          // Findings are recomputed on every save; their order is stable.
          <FindingRow
            key={position}
            lead={<CmsToneIcon tone={finding.severity} />}
          >
            <Text type="body" weight="semibold">
              {toFindingLine(finding.rule)}
            </Text>
            {/* The language sits on a body line, as on the board. */}
            <Text type="body" display="block">
              <Text type="supporting" size="xsm" color="secondary">
                {finding.locale === null
                  ? CHECKS_COPY.sharedField
                  : CMS_PUBLISHING_MESSAGES.localeNames[finding.locale]}
              </Text>
            </Text>
          </FindingRow>
        ))}
      </CmsList>
    </VStack>
  )
}
