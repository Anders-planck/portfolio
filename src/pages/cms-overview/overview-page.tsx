import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { List, ListItem } from '@astryxdesign/core/List'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { LiveViolations } from '../../entities/release/live-violations'
import { toCostLabel } from '../../features/ai-assist/to-cost-label'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'

export type Overview = FunctionReturnType<typeof api.overview.getOverview>

const COPY = CMS_AUDIT_MESSAGES.overview

/** The assistant: proposals waiting and the month's spend against its budget. */
function AiSection({ overview }: { overview: Overview }) {
  const { ai } = overview
  return (
    <VStack gap={1}>
      <Heading level={2}>{COPY.ai.title}</Heading>
      {ai.isConfigured ? (
        <>
          <Text>{COPY.ai.pending(String(ai.pendingCount))}</Text>
          <Text type="supporting" color="secondary">
            {COPY.ai.spend(
              toCostLabel(ai.spentUsd),
              toCostLabel(ai.budgetUsd),
              String(ai.requestCount),
            )}
          </Text>
        </>
      ) : (
        <>
          <Text>{COPY.ai.notConfigured}</Text>
          <Text type="supporting" color="secondary">
            {COPY.ai.notConfiguredDetail}
          </Text>
        </>
      )}
    </VStack>
  )
}

/** The last release and what is scheduled after it. */
function LastReleaseSection({ overview }: { overview: Overview }) {
  const { lastRelease, scheduled } = overview
  return (
    <VStack gap={1}>
      <Heading level={2}>{COPY.lastRelease.title}</Heading>
      {lastRelease.kind === 'none' ? (
        <>
          <Text>{COPY.lastRelease.none}</Text>
          <Text type="supporting" color="secondary">
            {COPY.lastRelease.noneHint}
          </Text>
        </>
      ) : (
        <HStack gap={2} align="center" wrap="wrap">
          <Text>{formatCmsDateTime(lastRelease.at)}</Text>
          {lastRelease.isRollback && (
            <Token label={COPY.lastRelease.rollback} size="sm" />
          )}
          {lastRelease.note !== '' && (
            <Text color="secondary">{lastRelease.note}</Text>
          )}
        </HStack>
      )}
      <Text type="supporting" color="secondary">
        {scheduled.count === 0 || scheduled.nextAt === null
          ? COPY.lastRelease.noScheduled
          : COPY.lastRelease.scheduled(
              String(scheduled.count),
              formatCmsDateTime(scheduled.nextAt),
            )}
      </Text>
    </VStack>
  )
}

/** The drafts waiting to go live and what their checks say. */
function DraftsSection({ overview }: { overview: Overview }) {
  const { drafts, draftChecks } = overview
  return (
    <VStack gap={2}>
      <Heading level={2}>{COPY.drafts.title}</Heading>
      {drafts.total === 0 ? (
        <Text>{COPY.drafts.allPublished}</Text>
      ) : (
        <>
          <Text>
            {COPY.drafts.value(String(drafts.total))}
            {drafts.newCount > 0 &&
              ` · ${COPY.drafts.detail(String(drafts.newCount))}`}
          </Text>
          <List density="compact">
            {drafts.listed.map((draft) => (
              <ListItem
                key={`${draft.collection}/${draft.key}`}
                label={`${CMS_PUBLISHING_MESSAGES.collections[draft.collection]} · ${draft.title}`}
                description={
                  draft.isNew ? COPY.drafts.isNew : COPY.drafts.isChanged
                }
              />
            ))}
          </List>
          <HStack gap={3} align="center" wrap="wrap">
            <Button
              variant="primary"
              label={COPY.reviewAndPublish}
              href={`${CMS_PATHNAME}/pubblica`}
            />
            <Text type="supporting" color="secondary">
              {draftChecks.blockCount === 0 && draftChecks.warnCount === 0
                ? COPY.checks.clean
                : [
                    COPY.checks.blocks(String(draftChecks.blockCount)),
                    COPY.checks.warns(String(draftChecks.warnCount)),
                  ].join(' · ')}
            </Text>
          </HStack>
        </>
      )}
    </VStack>
  )
}

/** Whether the numbers' sources are healthy, and where to look if not. */
function SourcesSection({ overview }: { overview: Overview }) {
  const { sources } = overview
  const problemCount =
    sources.failingCount + sources.expiredCount + sources.awaitingCount
  return (
    <VStack gap={1}>
      <Heading level={2}>{COPY.sources.title}</Heading>
      {problemCount === 0 ? (
        <Text>{COPY.sources.healthy}</Text>
      ) : (
        <>
          <Text>{COPY.sources.problems(String(problemCount))}</Text>
          <Text type="supporting" color="secondary">
            {COPY.sources.detail(
              String(sources.failingCount),
              String(sources.expiredCount),
              String(sources.awaitingCount),
            )}
          </Text>
        </>
      )}
      <Link href={`${CMS_PATHNAME}/fonti`}>{COPY.sources.open}</Link>
    </VStack>
  )
}

/**
 * Panoramica: the site's state at a glance, read from the same data as the
 * screens it points to (resolution 15). Props-driven: `CmsOverviewPage`
 * reads the overview.
 */
export function OverviewPage({ overview }: { overview: Overview }) {
  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={1}>{COPY.title}</Heading>
        <Text type="body" as="p">
          {COPY.description}
        </Text>
        <Link href="/">{COPY.viewSite}</Link>
      </VStack>
      <LastReleaseSection overview={overview} />
      <DraftsSection overview={overview} />
      <VStack gap={2}>
        <Heading level={2}>{COPY.live.title}</Heading>
        {overview.liveViolations.length === 0 ? (
          <Text>{COPY.live.clean}</Text>
        ) : (
          <LiveViolations violations={overview.liveViolations} />
        )}
      </VStack>
      <SourcesSection overview={overview} />
      <AiSection overview={overview} />
    </VStack>
  )
}
