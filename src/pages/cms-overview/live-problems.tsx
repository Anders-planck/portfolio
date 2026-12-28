import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toEditorPath } from '../../entities/release/to-editor-path'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { toFieldLabel } from '../../shared/i18n/to-field-label'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import type { Overview } from './overview-page'

const COPY = CMS_AUDIT_MESSAGES.overview

const FINDING_COPY: Readonly<Record<string, string>> =
  CMS_MESSAGES.checks.findings

export const toFindingLabel = (rule: string) =>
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

/**
 * What one row stands for. There is a finding per field and language, but a
 * source with no value is one row wherever it is cited, and a missing
 * translation one per document and language; the rest name their field.
 */
function toRowKey(violation: Violation, position: number) {
  if (violation.metricKey !== undefined && violation.sourceLabel !== null) {
    return `source:${violation.metricKey}`
  }
  if (violation.rule === 'translation-coverage') {
    return `translation:${violation.collection}/${violation.key}/${String(violation.locale)}`
  }
  // Findings are recomputed on every save; their order is stable.
  return `finding:${String(position)}`
}

function toLiveRows(violations: readonly Violation[]) {
  const rows = new Map<string, Violation>()
  violations.forEach((violation, position) => {
    const key = toRowKey(violation, position)
    if (!rows.has(key)) {
      rows.set(key, violation)
    }
  })
  return [...rows].map(([key, violation]) => ({ key, violation }))
}

/** A source opens Fonti, as the board draws it; the rest, the document. */
function OpenButton({ violation }: { violation: Violation }) {
  const { sourceLabel } = violation
  return (
    <Button
      size="sm"
      label={COPY.live.openDocument(sourceLabel ?? violation.title)}
      href={
        sourceLabel === null ? toEditorPath(violation) : `${CMS_PATHNAME}/fonti`
      }
    >
      {COPY.live.open}
    </Button>
  )
}

/** Live content that fails a rule now (ADR 0003). */
export function LiveProblems({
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
            {toLiveRows(violations).map(({ key, violation }) => (
              <CmsRow
                key={key}
                lead={<CmsToneIcon tone={violation.severity} />}
                title={
                  RULE_NAMES[violation.rule] ?? toFindingLabel(violation.rule)
                }
                description={toViolationDetail(violation)}
                end={<OpenButton violation={violation} />}
              />
            ))}
          </CmsList>
        </>
      )}
    </VStack>
  )
}
