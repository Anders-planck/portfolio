import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { OverviewPage } from './overview-page'

const OVERVIEW_QUERY_OPTIONS = convexQueryOptions(api.overview.getOverview, {})

/** `/cms` on the owner's Convex functions. */
export function CmsOverviewPage() {
  const overview = useQuery(OVERVIEW_QUERY_OPTIONS)

  if (overview.isError) {
    return <Banner status="error" title={CMS_PUBLISHING_MESSAGES.loadFailed} />
  }
  if (overview.isPending) {
    return (
      <Text type="body" role="status">
        {CMS_PUBLISHING_MESSAGES.loading}
      </Text>
    )
  }
  return <OverviewPage overview={overview.data} />
}
