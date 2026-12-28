import { Center } from '@astryxdesign/core/Center'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import { useQuery } from '@tanstack/react-query'

import { api } from '../../../convex/_generated/api'
import type { ProjectFinding } from '../../entities/project/project-draft'
import { toFindingText } from '../../entities/release/to-finding-text'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import { isMarkedFinding } from '../../widgets/project-editor/marked-fields'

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

export function PassedIcon() {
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
export function CheckList({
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
                CHECKS_COPY.rowSeverities[finding.severity],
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
