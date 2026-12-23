import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { ReactNode } from 'react'

import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { toCostLabel } from '../../features/ai-assist/to-cost-label'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import type { Overview } from './overview-page'
import { countSourceProblems } from './overview-tiles'

const COPY = CMS_AUDIT_MESSAGES.overview

function AsideCard({ children }: { children: ReactNode }) {
  return (
    <Card variant="muted">
      <VStack gap={3}>{children}</VStack>
    </Card>
  )
}

function CardTitle({ children }: { children: string }) {
  return (
    <Heading level={3} accessibilityLevel={2}>
      {children}
    </Heading>
  )
}

/** A bold line over a small one. */
function Lines({ main, detail }: { main: string; detail: string }) {
  return (
    <VStack className="min-w-0">
      <Text type="body" weight="semibold">
        {main}
      </Text>
      <Text type="supporting" color="secondary">
        {detail}
      </Text>
    </VStack>
  )
}

/** The last release and what is scheduled after it. */
function LastReleaseCard({ overview }: { overview: Overview }) {
  const { lastRelease, scheduled } = overview
  const next =
    scheduled.count === 0 || scheduled.nextAt === null
      ? COPY.lastRelease.noScheduled
      : COPY.lastRelease.scheduled(
          String(scheduled.count),
          formatCmsDateTime(scheduled.nextAt),
        )
  return (
    <AsideCard>
      <HStack justify="between" align="center" gap={2}>
        <CardTitle>{COPY.lastRelease.title}</CardTitle>
        {lastRelease.kind === 'release' && (
          <Token
            color="green"
            label={COPY.lastRelease.online}
            className="shrink-0"
          />
        )}
      </HStack>
      {lastRelease.kind === 'none' ? (
        <Lines
          main={COPY.lastRelease.none}
          // A first publication may already be waiting for its time.
          detail={scheduled.count === 0 ? COPY.lastRelease.noneHint : next}
        />
      ) : (
        <Lines
          main={lastRelease.note || formatCmsDateTime(lastRelease.at)}
          detail={[
            lastRelease.isRollback && COPY.lastRelease.rollback,
            lastRelease.note !== '' && formatCmsDateTime(lastRelease.at),
            next,
          ]
            .filter(Boolean)
            .join(' · ')}
        />
      )}
      <Button
        label={COPY.lastRelease.open}
        href={`${CMS_PATHNAME}/pubblica`}
        className="bg-surface"
      />
    </AsideCard>
  )
}

/** Whether the numbers' sources are healthy, and where to look if not. */
function SourcesCard({ sources }: { sources: Overview['sources'] }) {
  const problems = countSourceProblems(sources)
  return (
    <AsideCard>
      <CardTitle>{COPY.sources.title}</CardTitle>
      <HStack justify="between" align="center" gap={2}>
        {problems === 0 ? (
          <Text type="body">{COPY.sources.healthy}</Text>
        ) : (
          <Lines
            main={COPY.sources.problems(String(problems))}
            detail={COPY.sources.detail(
              sources.failingCount,
              sources.expiredCount,
              sources.awaitingCount,
            )}
          />
        )}
        <Link
          href={`${CMS_PATHNAME}/fonti`}
          weight="semibold"
          size="sm"
          hasUnderline
          className="-my-3.5 py-3.5 whitespace-nowrap"
        >
          {COPY.sources.open}
        </Link>
      </HStack>
    </AsideCard>
  )
}

/** The assistant: proposals waiting and the month's spend against its budget. */
function AiCard({ ai }: { ai: Overview['ai'] }) {
  return (
    <AsideCard>
      <CardTitle>{COPY.ai.title}</CardTitle>
      {ai.isConfigured ? (
        <>
          <HStack justify="between" className="gap-2.5">
            <Text type="body">{COPY.ai.pending}</Text>
            <Text type="body" weight="semibold">
              {ai.pendingCount}
            </Text>
          </HStack>
          <HStack justify="between" className="gap-2.5">
            <Text type="body">{COPY.ai.month(String(ai.requestCount))}</Text>
            <Text type="body" weight="semibold" className="text-wrap">
              {COPY.ai.spend(
                toCostLabel(ai.spentUsd),
                toCostLabel(ai.budgetUsd),
              )}
            </Text>
          </HStack>
          <ProgressBar
            label={COPY.ai.budget}
            isLabelHidden
            value={ai.spentUsd}
            max={ai.budgetUsd}
          />
        </>
      ) : (
        <Lines
          main={COPY.ai.notConfigured}
          detail={COPY.ai.notConfiguredDetail}
        />
      )}
    </AsideCard>
  )
}

/** The grey cards beside the lists. */
export function OverviewAside({ overview }: { overview: Overview }) {
  return (
    <VStack gap={4} className="min-w-0">
      <LastReleaseCard overview={overview} />
      <SourcesCard sources={overview.sources} />
      <AiCard ai={overview.ai} />
    </VStack>
  )
}
