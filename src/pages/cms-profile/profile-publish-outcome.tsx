import { Banner } from '@astryxdesign/core/Banner'

import {
  PublishOutcomeBanner,
  type PublishState,
} from '../../entities/release/publish-outcome-banner'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'

/** The last publish of the Profile, or a click refused for a title line. */
export type ProfilePublishState = PublishState | { kind: 'refusedForTitle' }

/**
 * What the last publish of the Profile did. One refused here, for a title
 * line the phone cannot hold, is blocked like one the server refuses.
 */
export function ProfilePublishOutcome({
  publishState,
}: {
  publishState: ProfilePublishState
}) {
  return publishState.kind === 'refusedForTitle' ? (
    <Banner
      status="error"
      title={CMS_MESSAGES.publish.blocked}
      description={CMS_MESSAGES.profile.titleTooWideBlock}
    />
  ) : (
    <PublishOutcomeBanner publishState={publishState} />
  )
}
