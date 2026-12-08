import { describe, expect, test } from 'vitest'

import { toEstimatedCostUsd, toMonthStartMs, toWorstCaseCostUsd } from './cost'
import { AI_MODEL_IDS } from './modes'

describe('the cost of a request', () => {
  test('is the tokens read and written at the model price per million', () => {
    // Sonnet 5.5: $2 in, $10 out per million tokens.
    expect(
      toEstimatedCostUsd(AI_MODEL_IDS.sonnet, {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      }),
    ).toBeCloseTo(12, 10)
    // Haiku 5.5: $0.10 in, $0.50 out per million tokens.
    expect(
      toEstimatedCostUsd(AI_MODEL_IDS.haiku, {
        inputTokens: 2_000_000,
        outputTokens: 100_000,
      }),
    ).toBeCloseTo(0.25, 10)
  })

  test('is zero for a request that used no tokens', () => {
    expect(
      toEstimatedCostUsd(AI_MODEL_IDS.sonnet, {
        inputTokens: 0,
        outputTokens: 0,
      }),
    ).toBe(0)
  })

  test('the worst case counts the whole output cap, so a budget is never passed by one request', () => {
    const worst = toWorstCaseCostUsd(AI_MODEL_IDS.sonnet, {
      inputCharacters: 3000,
      maxOutputTokens: 4000,
    })
    expect(worst).toBeGreaterThanOrEqual(
      toEstimatedCostUsd(AI_MODEL_IDS.sonnet, {
        inputTokens: 0,
        outputTokens: 4000,
      }),
    )
  })
})

describe('the month a budget counts in', () => {
  test('starts on the first day of the month, UTC', () => {
    expect(toMonthStartMs(Date.UTC(2026, 11, 8, 15, 30))).toBe(
      Date.UTC(2026, 11, 1),
    )
    expect(toMonthStartMs(Date.UTC(2026, 0, 1))).toBe(Date.UTC(2026, 0, 1))
  })
})
