import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { ActivityPage } from './activity-page'

const ACTIVITY_QUERY_OPTIONS = convexQueryOptions(api.activity.listActivity, {})
const RELEASES_QUERY_OPTIONS = convexQueryOptions(
  api.publishing.listReleases,
  {},
)

/** `/cms/attivita` on the owner's Convex functions. */
export function CmsActivityPage() {
  const activity = useQuery(ACTIVITY_QUERY_OPTIONS)
  const releases = useQuery(RELEASES_QUERY_OPTIONS)

  if (activity.isError || releases.isError) {
    return <Banner status="error" title={CMS_PUBLISHING_MESSAGES.loadFailed} />
  }
  if (activity.isPending || releases.isPending) {
    return (
      <Text type="body" role="status">
        {CMS_PUBLISHING_MESSAGES.loading}
      </Text>
    )
  }
  return (
    <ActivityPage
      rows={activity.data}
      releaseTimes={
        new Map(releases.data.map((release) => [release.releaseId, release.at]))
      }
    />
  )
}
