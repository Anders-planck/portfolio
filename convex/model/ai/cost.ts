import type { AiModelId } from './modes'
import { AI_MODEL_IDS } from './modes'

/**
 * What a request costs and which month a budget counts in (pure). The prices
 * are the providers' list prices per million tokens; the cost is an
 * estimate from the token counts the provider reports, never a bill.
 */

const TOKENS_PER_MILLION = 1_000_000

const PRICE_PER_MILLION_TOKENS_USD: Readonly<
  Record<AiModelId, { input: number; output: number }>
> = {
  [AI_MODEL_IDS.sonnet]: { input: 2, output: 10 },
  [AI_MODEL_IDS.haiku]: { input: 0.1, output: 0.5 },
}

/** Italian and code average well under four characters a token: counted high. */
const CHARACTERS_PER_TOKEN = 2.5

/** The prompt around the text: instructions, the glossary and the framing. */
const PROMPT_OVERHEAD_TOKENS = 1500

/** Tokens a run used; the output includes any the model spent thinking. */
export interface RunUsage {
  inputTokens: number
  outputTokens: number
}

export function toEstimatedCostUsd(model: AiModelId, usage: RunUsage): number {
  const price = PRICE_PER_MILLION_TOKENS_USD[model]
  return (
    (usage.inputTokens * price.input + usage.outputTokens * price.output) /
    TOKENS_PER_MILLION
  )
}

function toInputTokensFromCharacters(characters: number): number {
  return Math.ceil(characters / CHARACTERS_PER_TOKEN) + PROMPT_OVERHEAD_TOKENS
}

/** The most one request can cost: its prompt, and the model writing up to the cap. */
export function toWorstCaseCostUsd(
  model: AiModelId,
  request: { inputCharacters: number; maxOutputTokens: number },
): number {
  return toEstimatedCostUsd(model, {
    inputTokens: toInputTokensFromCharacters(request.inputCharacters),
    outputTokens: request.maxOutputTokens,
  })
}

/**
 * What a run that was stopped probably used, from what it was given and had
 * written: the provider reports no usage for a stream that is cut short.
 */
export function toEstimatedUsageFromCharacters(request: {
  inputCharacters: number
  outputCharacters: number
}): { inputTokens: number; outputTokens: number } {
  return {
    inputTokens: toInputTokensFromCharacters(request.inputCharacters),
    outputTokens: Math.ceil(request.outputCharacters / CHARACTERS_PER_TOKEN),
  }
}

/** The first instant (UTC) of the month `now` is in: when its budget starts. */
export function toMonthStartMs(now: number): number {
  const date = new Date(now)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)
}
