import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import type { PublishState } from './publish-outcome-banner'
import { toFindingSentence } from './to-finding-text'

const COPY = CMS_MESSAGES.publish.blockedBeside

/**
 * Why the publish just pressed did not happen, to show beside its button:
 * how many blocks, then each one. Nothing for any other outcome.
 */
export function PublishBlockNotice({
  publishState,
}: {
  publishState: PublishState
}) {
  if (
    publishState.kind !== 'answered' ||
    publishState.outcome.status !== 'blocked'
  ) {
    return null
  }
  const blocks = publishState.outcome.findings.filter(
    ({ severity }) => severity === 'block',
  )
  const sentences = blocks
    .map((finding) => toFindingSentence(finding))
    .join(' ')
  // After the count the first sentence goes on in lower case.
  const said = `${sentences.charAt(0).toLowerCase()}${sentences.slice(1)}`
  return (
    <CmsNotice tone="err" isTopAligned lead={COPY.lead}>
      {`${COPY.count(blocks.length)}: ${said}`}
    </CmsNotice>
  )
}
