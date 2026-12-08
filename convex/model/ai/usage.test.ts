import { expect, test } from 'vitest'

import { toRunUsage } from './usage'

test('the provider total is used when it holds everything', () => {
  expect(
    toRunUsage({
      inputTokens: 100,
      outputTokens: 50,
      outputTokenDetails: { textTokens: 30, reasoningTokens: 20 },
    }),
  ).toEqual({ inputTokens: 100, outputTokens: 50 })
})

test('thinking tokens the total leaves out are charged', () => {
  expect(
    toRunUsage({
      inputTokens: 100,
      outputTokens: 30,
      outputTokenDetails: { textTokens: 30, reasoningTokens: 200 },
    }),
  ).toEqual({ inputTokens: 100, outputTokens: 230 })
})

test('counts the provider did not report are zero', () => {
  expect(
    toRunUsage({
      inputTokens: undefined,
      outputTokens: undefined,
      outputTokenDetails: { textTokens: undefined, reasoningTokens: undefined },
    }),
  ).toEqual({ inputTokens: 0, outputTokens: 0 })
})
