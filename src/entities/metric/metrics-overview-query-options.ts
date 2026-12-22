import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'

/** The owner's metrics with their sources and current readings (ADR 0004). */
export const METRICS_OVERVIEW_QUERY_OPTIONS = convexQueryOptions(
  api.metrics.getSourcesOverview,
  {},
)
