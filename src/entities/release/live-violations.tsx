import { Banner } from '@astryxdesign/core/Banner'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { DraftChecks } from './draft-checks'

/** Live content that fails a rule now, as the rules engine reports it. */
export type LiveViolation = FunctionReturnType<
  typeof api.rules.listLiveViolations
>[number]

const COPY = CMS_PUBLISHING_MESSAGES.publish.liveViolations

/** The findings of each document, in the order they came. */
function groupByDocument(violations: readonly LiveViolation[]) {
  const groups = new Map<string, LiveViolation[]>()
  for (const violation of violations) {
    const path = `${violation.collection}/${violation.key}`
    groups.set(path, [...(groups.get(path) ?? []), violation])
  }
  return [...groups.entries()]
}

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
    <VStack gap={3}>
      <Banner
        status="warning"
        title={COPY.title}
        description={COPY.description}
      />
      {groupByDocument(violations).map(([path, findings]) => (
        <VStack key={path} gap={2}>
          <Heading level={3}>{toDocumentName(findings)}</Heading>
          <DraftChecks
            findings={findings}
            passedLabel={CMS_PUBLISHING_MESSAGES.publish.checks.passed}
            toFieldLabel={(field) => field}
          />
        </VStack>
      ))}
    </VStack>
  )
}

function toDocumentName(findings: readonly LiveViolation[]) {
  const [first] = findings
  return first === undefined
    ? ''
    : `${CMS_PUBLISHING_MESSAGES.collections[first.collection]} · ${first.key}`
}
