import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import type { PublishState } from './publish-outcome-banner'
import { toFindingSentence } from './to-finding-text'

const COPY = CMS_MESSAGES.publish.blockedBeside
const MISSING: Readonly<Record<string, string>> =
  CMS_MESSAGES.checks.milestoneMissing

type Finding = Parameters<typeof toFindingSentence>[0] & {
  severity: 'block' | 'warn'
}

/** Whether the last publish was stopped by the checks. */
export function isStoppedByChecks(publishState: PublishState) {
  return (
    publishState.kind === 'answered' &&
    publishState.outcome.status === 'blocked'
  )
}

/** What a step's `milestone-name` finding says is missing, if it is one. */
export function toMissingName(finding: { rule: string; field: string }) {
  return finding.rule === 'milestone-name' ? MISSING[finding.field] : undefined
}

/**
 * The blocks to say beside the publish button: after a publish the checks
 * stopped, the ones still there now (`findings` are the live checks), none
 * once they are fixed or for any other outcome.
 */
export function toBlocksBeside<Checked extends Finding>(
  publishState: PublishState,
  findings: readonly Checked[],
): Checked[] {
  if (!isStoppedByChecks(publishState)) {
    return []
  }
  return findings.filter(({ severity }) => severity === 'block')
}

/**
 * Why the publish just pressed did not happen, beside its button: how many
 * blocks, then each one (`toBlocksBeside`). Nothing without blocks.
 */
export function PublishBlockedNotice({
  blocks,
}: {
  blocks: readonly Finding[]
}) {
  if (blocks.length === 0) {
    return null
  }
  const sentences = blocks.map(toBlockSentence).join(' ')
  return (
    <CmsNotice tone="err" isTopAligned lead={COPY.lead}>
      {COPY.line(blocks.length, sentences)}
    </CmsNotice>
  )
}

/** A step's missing name says which one («Manca il nome breve · italiano.»). */
function toBlockSentence(finding: Finding) {
  const missing = toMissingName(finding)
  return missing === undefined || finding.locale === null
    ? toFindingSentence(finding)
    : `${CMS_MESSAGES.checks.findingWhere(missing, CMS_PUBLISHING_MESSAGES.localeNames[finding.locale])}.`
}
