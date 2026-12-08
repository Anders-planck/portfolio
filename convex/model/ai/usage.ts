import type { RunUsage } from './cost'

/**
 * What a finished run used, from what the provider reported (pure). The
 * output count is the larger of the total and the sum of its parts, so
 * tokens spent thinking are charged whichever way the provider reports them.
 */

export interface ReportedUsage {
  inputTokens: number | undefined
  outputTokens: number | undefined
  outputTokenDetails: {
    textTokens: number | undefined
    reasoningTokens: number | undefined
  }
}

export function toRunUsage(reported: ReportedUsage): RunUsage {
  const { textTokens, reasoningTokens } = reported.outputTokenDetails
  const parts = (textTokens ?? 0) + (reasoningTokens ?? 0)
  return {
    inputTokens: reported.inputTokens ?? 0,
    outputTokens: Math.max(reported.outputTokens ?? 0, parts),
  }
}
