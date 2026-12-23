import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import { toKindAndTitle } from './to-document-label'
import { toFindingPlace, toFindingText } from './to-finding-text'
import { WholeText } from './whole-text'

/** Live content that fails a rule now, as the rules engine reports it. */
export type LiveViolation = FunctionReturnType<
  typeof api.rules.listLiveViolations
>[number]

const COPY = CMS_PUBLISHING_MESSAGES.publish.liveViolations

/**
 * Published content that no longer passes a rule (a term added, a check
 * made stricter, or a rollback to older content): it stays online, and the
 * owner is told where (ADR 0003). Nothing is shown when nothing fails.
 */
export function LiveViolations({
  violations,
}: {
  violations: readonly LiveViolation[]
}) {
  if (violations.length === 0) {
    return null
  }
  return (
    <VStack as="section" gap={3}>
      <Heading level={3} accessibilityLevel={2}>
        {COPY.title}
      </Heading>
      <Text type="body" size="sm" color="secondary" as="p">
        {COPY.description}
      </Text>
      <CmsList label={COPY.title}>
        {violations.map((violation, position) => (
          <CmsRow
            // Findings are recomputed on every save; their order is stable.
            key={position}
            lead={<CmsToneIcon tone={violation.severity} />}
            title={<WholeText>{toFindingText(violation.rule)}</WholeText>}
            description={
              <WholeText>
                {`${toKindAndTitle(violation.collection, violation.title)} · ${toFindingPlace(violation)}`}
              </WholeText>
            }
          />
        ))}
      </CmsList>
    </VStack>
  )
}
