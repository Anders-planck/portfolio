import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { api } from '../../../convex/_generated/api'
import {
  projectChecksQueryOptions,
  type ProjectFinding,
} from '../../entities/project/project-draft'
import { toFindingText } from '../../entities/release/to-finding-text'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import { isMarkedFinding } from '../../widgets/project-editor/marked-fields'
import type { ProjectSection } from '../../widgets/project-editor/to-project-sections'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor
const COPY = EDITOR_COPY.checks
const CHECKS_COPY = CMS_MESSAGES.checks

const RULES_QUERY_OPTIONS = convexQueryOptions(api.rules.getRulesOverview, {})

/** The checks said when they pass, with the findings that break each. */
const PASSED_CHECKS = [
  [
    'metric-numbers',
    ['free-numeral', 'unknown-metric', 'malformed-metric-reference'],
  ],
  ['project-ai-section', ['project-ai-section']],
  ['placeholder', ['placeholder']],
] as const

function PassedIcon() {
  return (
    <Center className="bg-success-muted text-on-success-muted size-8 shrink-0 rounded-full">
      <CmsIcon name="success" size="md" />
      <VisuallyHidden>{COPY.passedSign}</VisuallyHidden>
    </Center>
  )
}

/** The checks that are on and found nothing. */
function usePassedChecks(findings: readonly ProjectFinding[]) {
  const rules = useQuery(RULES_QUERY_OPTIONS)
  return PASSED_CHECKS.filter(([key, broken]) => {
    const check = rules.data?.checks.find((entry) => entry.key === key)
    const isOn =
      check !== undefined && (check.kind === 'always-on' || check.isEnabled)
    return (
      isOn &&
      !findings.some(({ rule }) => (broken as readonly string[]).includes(rule))
    )
  })
}

/** The editor's name for a field path; a list's carries the position. */
function toProjectFieldLabel(field: string): string {
  const [list = '', position, part = ''] = field.split('.')
  const toItemLabel = EDITOR_COPY.findingItems[`${list}.${part}`]
  return (
    EDITOR_COPY.findingFields[field] ??
    toItemLabel?.(String(Number(position) + 1)) ??
    EDITOR_COPY.otherField
  )
}

/**
 * The publish rules on the project's draft now (the same code publish runs),
 * worded for the owner: what blocks the publish and what only warns, then
 * what passes.
 */
function CheckList({
  findings,
  locale,
  onReachField,
}: {
  findings: readonly ProjectFinding[]
  locale: Locale
  /** A marked finding's row leads to its field. */
  onReachField: (field: string) => void
}) {
  const passed = usePassedChecks(findings)
  return (
    <CmsList label={COPY.title}>
      {findings.map((finding, position) => (
        <CmsRow
          // Findings are recomputed on every save; their order is stable.
          key={position}
          lead={<CmsToneIcon tone={finding.severity} />}
          // Both wrap: nothing else holds these sentences whole.
          title={
            <Text
              display="block"
              weight="semibold"
              className="whitespace-normal"
            >
              {toFindingText(finding.rule)}
            </Text>
          }
          description={
            <Text
              display="block"
              type="supporting"
              color="secondary"
              className="whitespace-normal"
            >
              {[
                CHECKS_COPY.severities[finding.severity],
                toProjectFieldLabel(finding.field),
                finding.locale === null
                  ? CHECKS_COPY.sharedField
                  : CMS_PUBLISHING_MESSAGES.localeNames[finding.locale],
              ].join(' · ')}
            </Text>
          }
          {...(isMarkedFinding(finding, locale) && {
            onClick: () => {
              onReachField(finding.field)
            },
            // The arrow on phones too, where a row has none: it leads on.
            hasChevron: false,
            end: (
              <HStack className="text-(--cms-faint-color)">
                <CmsIcon name="chevron" />
              </HStack>
            ),
          })}
        />
      ))}
      {passed.map(([key]) => (
        <CmsRow key={key} lead={<PassedIcon />} title={COPY.passed[key]} />
      ))}
    </CmsList>
  )
}

function toSummary(blocks: number, warnings: number): string {
  if (blocks > 0) {
    const counted = COPY.blocks(blocks)
    return warnings === 0 ? counted : `${counted}, ${COPY.warnings(warnings)}`
  }
  if (warnings === 0) {
    return COPY.clean
  }
  const counted = COPY.warnings(warnings)
  return `${counted.charAt(0).toUpperCase()}${counted.slice(1)}, ${COPY.noBlocks}`
}

function toBadge(blocks: number, warnings: number) {
  if (blocks > 0) {
    return <Token color="red" label={COPY.blockBadge(blocks)} />
  }
  return warnings > 0 ? (
    <Token color="yellow" label={COPY.warnBadge(warnings)} />
  ) : undefined
}

/** The editor's last section: what the rules say and publishing the project. */
/** The green sign only once the checks have answered and passed. */
function toChecksMark(isRead: boolean, count: number, tone: 'block' | 'warn') {
  if (count > 0) {
    return <CmsToneIcon tone={tone} />
  }
  return isRead ? <PassedIcon /> : '…'
}

export function useChecksSection({
  projectKey,
  locale,
  onReachField,
  isPublishDisabled,
  onPublish,
  notice,
}: {
  projectKey: string
  locale: Locale
  onReachField: (field: string) => void
  isPublishDisabled: boolean
  onPublish: () => Promise<void>
  /** What the last publish said, while the panel covers the page. */
  notice: ReactNode
}): ProjectSection {
  const checks = useQuery(projectChecksQueryOptions(projectKey))
  const findings = checks.data ?? []
  const blocks = findings.filter(({ severity }) => severity === 'block').length
  const warnings = findings.length - blocks
  const tone = blocks > 0 ? 'block' : 'warn'
  return {
    id: 'checks',
    mark: toChecksMark(checks.isSuccess, findings.length, tone),
    title: COPY.title,
    step: COPY.title,
    summary: checks.isError
      ? EDITOR_COPY.checksFailed
      : checks.isSuccess
        ? toSummary(blocks, warnings)
        : COPY.loading,
    description: COPY.description,
    panelBadge: toBadge(blocks, warnings),
    fields: (
      <>
        {checks.isError && (
          <CmsNotice tone="err">{EDITOR_COPY.checksFailed}</CmsNotice>
        )}
        {checks.isSuccess && (
          <CheckList
            findings={findings}
            locale={locale}
            onReachField={onReachField}
          />
        )}
        {notice}
      </>
    ),
    footer: (
      <Button
        size="lg"
        variant="primary"
        className="flex-1"
        label={EDITOR_COPY.publishProject}
        isDisabled={isPublishDisabled}
        clickAction={onPublish}
      />
    ),
  }
}
