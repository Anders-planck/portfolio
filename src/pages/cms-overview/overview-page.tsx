import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { toEditorPath } from '../../entities/release/to-editor-path'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { toFieldLabel } from '../../shared/i18n/to-field-label'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { CmsStatus } from '../../shared/ui/cms/cms-status'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { FailedSchedules } from './failed-schedules'
import { OverviewAside } from './overview-aside'
import { OverviewTiles } from './overview-tiles'

export type Overview = FunctionReturnType<typeof api.overview.getOverview>

const COPY = CMS_AUDIT_MESSAGES.overview

/**
 * Panoramica: the site's state at a glance, read from the same data as the
 * screens it points to (resolution 15). Props-driven: `CmsOverviewPage`
 * reads the overview.
 */
export function OverviewPage({ overview }: { overview: Overview }) {
  const isPhone = useIsPhoneCms()
  // Beside «Vedi il sito», «Rivedi e pubblica» is whole from 375px on macOS and
  // only later on Linux, whose text is wider: under 384px one per row.
  const isOneActionPerRow = useMediaQuery('(max-width: 383px)')
  const actionWidth = isOneActionPerRow ? 'basis-full!' : ''
  return (
    <>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        actions={
          <>
            <Button
              label={COPY.viewSite}
              icon={<CmsIcon name="external" />}
              href="/"
              className={actionWidth}
            />
            <Button
              variant="primary"
              label={COPY.reviewAndPublish}
              icon={<CmsIcon name="publish" />}
              href={`${CMS_PATHNAME}/pubblica`}
              className={actionWidth}
            />
          </>
        }
      />
      <OverviewTiles overview={overview} />
      <Grid
        gap={4}
        align="start"
        className={
          isPhone ? 'grid-cols-1' : 'grid-cols-(--cms-overview-columns)'
        }
      >
        <VStack className="min-w-0 gap-4.5">
          <FailedSchedules releases={overview.failedSchedules} />
          <PendingDrafts drafts={overview.drafts} />
          <LiveProblems violations={overview.liveViolations} />
        </VStack>
        <OverviewAside overview={overview} />
      </Grid>
    </>
  )
}

const FINDING_COPY: Readonly<Record<string, string>> =
  CMS_MESSAGES.checks.findings

const toFindingLabel = (rule: string) =>
  FINDING_COPY[rule] ?? CMS_MESSAGES.checks.otherFinding(rule)

const RULE_NAMES: Readonly<Record<string, string>> = {
  ...CMS_AUDIT_MESSAGES.activity.rules,
  ...COPY.live.ruleNames,
}

type Violation = Overview['liveViolations'][number]

/** A source with no value says which; a translation, the language. */
function toViolationDetail(violation: Violation) {
  if (violation.sourceLabel !== null) {
    return violation.sourceLabel
  }
  const language =
    violation.locale === null
      ? CMS_MESSAGES.checks.sharedField
      : CMS_PUBLISHING_MESSAGES.localeNames[violation.locale]
  return CMS_MESSAGES.checks.findingWhere(
    violation.rule === 'translation-coverage'
      ? violation.title
      : `${violation.title} · ${toFieldLabel(violation.field).toLowerCase()}`,
    language,
  )
}

type Draft = Overview['drafts']['listed'][number]

function toDraftStatus(draft: Draft) {
  if (draft.blockingRule !== null) {
    return <CmsStatus tone="err" label={COPY.drafts.isBlocked} />
  }
  return draft.isNew ? (
    <CmsStatus tone="ok" label={COPY.drafts.isNew} />
  ) : (
    <CmsStatus tone="info" label={COPY.drafts.isChanged} />
  )
}

function toDraftDetail({ collection, blockingRule }: Draft) {
  const name = CMS_PUBLISHING_MESSAGES.collections[collection]
  return blockingRule === null
    ? name
    : `${name} · ${toFindingLabel(blockingRule)}`
}

/** The drafts waiting to go live, each with its state. */
function PendingDrafts({ drafts }: { drafts: Overview['drafts'] }) {
  return (
    <VStack as="section" gap={3}>
      <Heading level={3} accessibilityLevel={2}>
        {COPY.drafts.title}
      </Heading>
      {drafts.total === 0 ? (
        <CmsEmpty title={COPY.drafts.allPublished} />
      ) : (
        <CmsList>
          {drafts.listed.map((draft) => (
            <CmsRow
              key={`${draft.collection}/${draft.key}`}
              href={toEditorPath(draft)}
              title={draft.title}
              description={toDraftDetail(draft)}
              end={toDraftStatus(draft)}
            />
          ))}
        </CmsList>
      )}
    </VStack>
  )
}

/** Live content that fails a rule now (ADR 0003). */
function LiveProblems({
  violations,
}: {
  violations: Overview['liveViolations']
}) {
  return (
    <VStack as="section" gap={3}>
      <Heading level={3} accessibilityLevel={2}>
        {COPY.live.title}
      </Heading>
      {violations.length === 0 ? (
        <CmsEmpty title={COPY.live.clean} />
      ) : (
        <>
          <Text
            type="body"
            size="sm"
            color="secondary"
            as="p"
            className="max-w-(--cms-prose-width)"
          >
            {CMS_PUBLISHING_MESSAGES.publish.liveViolations.description}
          </Text>
          <CmsList>
            {violations.map((violation, position) => (
              <CmsRow
                // Findings are recomputed on every save; their order is stable.
                key={position}
                lead={<CmsToneIcon tone={violation.severity} />}
                title={
                  RULE_NAMES[violation.rule] ?? toFindingLabel(violation.rule)
                }
                description={toViolationDetail(violation)}
                end={
                  <Button
                    size="sm"
                    label={COPY.live.openDocument(violation.title)}
                    href={toEditorPath(violation)}
                  >
                    {COPY.live.open}
                  </Button>
                }
              />
            ))}
          </CmsList>
        </>
      )}
    </VStack>
  )
}
