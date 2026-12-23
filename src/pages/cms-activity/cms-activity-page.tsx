import { useQuery } from '@tanstack/react-query'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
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
    return (
      <CmsNotice tone="err">{CMS_PUBLISHING_MESSAGES.loadFailed}</CmsNotice>
    )
  }
  if (activity.isPending || releases.isPending) {
    return <CmsLoading />
  }
  return (
    <ActivityPage
      rows={activity.data}
      releases={
        new Map(releases.data.map((release) => [release.releaseId, release]))
      }
    />
  )
}
