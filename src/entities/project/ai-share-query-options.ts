import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'

/** The share of work made with an agent, as the page will write it. */
export type AiSharePreviewFigures = FunctionReturnType<
  typeof api.projects.previewAiShare
>

export function aiShareQueryOptions(keys: {
  countMetricKey: string
  totalMetricKey: string
}) {
  return convexQueryOptions(api.projects.previewAiShare, keys)
}
