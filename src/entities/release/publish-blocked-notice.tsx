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

/**
 * The blocks to say beside the publish button: after a publish the checks
 * stopped, the ones still there now (`findings` are the live checks), none
 * once they are fixed or for any other outcome.
 */
export function toBlocksBeside<Checked extends Finding>(
  publishState: PublishState,
  findings: readonly Checked[],
): Checked[] {
  if (
    publishState.kind !== 'answered' ||
    publishState.outcome.status !== 'blocked'
  ) {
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
  const missing =
    finding.rule === 'milestone-name' ? MISSING[finding.field] : undefined
  return missing === undefined || finding.locale === null
    ? toFindingSentence(finding)
    : `${missing} · ${CMS_PUBLISHING_MESSAGES.localeNames[finding.locale]}.`
}
