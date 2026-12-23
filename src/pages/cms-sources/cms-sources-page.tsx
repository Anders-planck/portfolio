import { useQuery } from '@tanstack/react-query'
import { useAction, useMutation } from 'convex/react'

import { api } from '../../../convex/_generated/api'
import { METRICS_OVERVIEW_QUERY_OPTIONS } from '../../entities/metric/metrics-overview-query-options'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { SOURCES_MESSAGES } from './sources-messages'
import { SourcesPage } from './sources-page'

/**
 * `/cms/fonti`: the Fonti screen on the owner's Convex functions (ADR 0004,
 * 0005). `SourcesPage` renders what it is given; this reads the overview
 * and hands it the commands.
 */
export function CmsSourcesPage() {
  const overview = useQuery(METRICS_OVERVIEW_QUERY_OPTIONS)
  const refreshNow = useAction(api.metrics.refreshNow)
  const createMetric = useMutation(api.metrics.createMetric)
  const recordManualCount = useMutation(api.metrics.recordManualCount)
  const chooseLargeNumberStyle = useMutation(api.metrics.chooseLargeNumberStyle)

  if (overview.isError) {
    return <CmsNotice tone="err" lead={SOURCES_MESSAGES.loadFailed} />
  }
  if (overview.isPending) {
    return <CmsLoading />
  }
  return (
    <SourcesPage
      overview={overview.data}
      onRefreshNow={async () => {
        await refreshNow({})
      }}
      onCreateMetric={createMetric}
      onRecordManualCount={recordManualCount}
      onChooseLargeNumberStyle={async (largeNumberStyle) => {
        await chooseLargeNumberStyle({ largeNumberStyle })
      }}
    />
  )
}
