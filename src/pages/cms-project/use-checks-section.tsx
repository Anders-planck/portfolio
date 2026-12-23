import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { Token } from '@astryxdesign/core/Token'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { api } from '../../../convex/_generated/api'
import {
  projectChecksQueryOptions,
  type ProjectFinding,
} from '../../entities/project/project-draft'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import type { ProjectSection } from '../../widgets/project-editor/to-project-sections'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor
const COPY = EDITOR_COPY.checks
const CHECKS_COPY = CMS_MESSAGES.checks
const FINDING_COPY: Readonly<Record<string, string>> = CHECKS_COPY.findings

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

/**
 * The publish rules on the project's draft now (the same code publish runs),
 * worded for the owner: what blocks the publish and what only warns, then
 * what passes.
 */
function CheckList({ findings }: { findings: readonly ProjectFinding[] }) {
  const passed = usePassedChecks(findings)
  return (
    <CmsList label={COPY.title}>
      {findings.map((finding, position) => (
        <CmsRow
          // Findings are recomputed on every save; their order is stable.
          key={position}
          lead={<CmsToneIcon tone={finding.severity} />}
          title={
            FINDING_COPY[finding.rule] ?? CHECKS_COPY.otherFinding(finding.rule)
          }
          description={[
            CHECKS_COPY.severities[finding.severity],
            EDITOR_COPY.findingFields[finding.field] ?? finding.field,
            finding.locale === null
              ? CHECKS_COPY.sharedField
              : CMS_MESSAGES.locale.names[finding.locale],
          ].join(' · ')}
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
export function useChecksSection({
  projectKey,
  isPublishDisabled,
  onPublish,
  notice,
}: {
  projectKey: string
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
    mark: findings.length > 0 ? <CmsToneIcon tone={tone} /> : <PassedIcon />,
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
        {checks.isSuccess && <CheckList findings={findings} />}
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
