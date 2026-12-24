import { Banner } from '@astryxdesign/core/Banner'
import { List, ListItem } from '@astryxdesign/core/List'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'

/** One publish-rule finding on a draft, as the editors receive it. */
export type DraftFinding = FunctionReturnType<
  typeof api.content.getDraftFindings
>[number]

const CHECKS_COPY = CMS_MESSAGES.checks
const FINDING_COPY: Readonly<Record<string, string>> = CHECKS_COPY.findings

export interface DraftChecksProps {
  findings: DraftFinding[]
  /** What the list says when nothing breaks a rule. */
  passedLabel: string
  /** The editor's own name for a field path, e.g. `subtitle`. */
  toFieldLabel: (field: string) => string
}

/**
 * The publish rules on the draft now (the same code publish runs), worded
 * for the owner: what blocks the publish and what only warns, with where.
 * A reserved-term finding says the field and locale, never the term.
 */
export function DraftChecks({
  findings,
  passedLabel,
  toFieldLabel,
}: DraftChecksProps) {
  if (findings.length === 0) {
    return <Banner status="success" title={passedLabel} />
  }
  return (
    <List density="compact">
      {findings.map((finding, position) => (
        <ListItem
          // Findings are recomputed on every save; their order is stable.
          key={position}
          startContent={
            <StatusDot
              variant={finding.severity === 'block' ? 'error' : 'warning'}
              label={CHECKS_COPY.severities[finding.severity]}
            />
          }
          label={
            FINDING_COPY[finding.rule] ?? CHECKS_COPY.otherFinding(finding.rule)
          }
          description={
            <Text type="supporting" color="secondary">
              {CHECKS_COPY.findingWhere(
                toFieldLabel(finding.field),
                finding.locale === null
                  ? CHECKS_COPY.sharedField
                  : CMS_PUBLISHING_MESSAGES.localeNames[finding.locale],
              )}
            </Text>
          }
        />
      ))}
    </List>
  )
}
