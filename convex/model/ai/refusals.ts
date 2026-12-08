import { type Infer, v } from 'convex/values'

/**
 * Why a run is not started (typed, the CMS words each one): expected
 * outcomes the owner must see, never thrown (DATA-03).
 */
export const startRefusalReasonValidator = v.union(
  v.literal('not-configured'),
  v.literal('budget-exceeded'),
  v.literal('no-document'),
  v.literal('no-source'),
  v.literal('source-too-long'),
  v.literal('mode-not-allowed'),
  v.literal('reserved-project'),
  v.literal('reserved-term-in-source'),
  v.literal('no-image'),
  v.literal('no-suggestion'),
  v.literal('not-retryable'),
)
export type StartRefusalReason = Infer<typeof startRefusalReasonValidator>
