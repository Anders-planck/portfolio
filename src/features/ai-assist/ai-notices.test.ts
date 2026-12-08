import { expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { runOrNotify, toDecisionNotice, toStartNotice } from './ai-notices'

test('a refused request or decision says why, and one that went through says nothing', () => {
  expect(
    toStartNotice({
      kind: 'started',
      suggestionId: 's1' as Id<'aiSuggestions'>,
    }),
  ).toBe('')
  expect(
    toStartNotice({ kind: 'refused', reason: 'budget-exceeded' }),
  ).toContain('budget')
  expect(toDecisionNotice({ kind: 'done', status: 'accepted' })).toBe('')
  expect(
    toDecisionNotice({ kind: 'refused', reason: 'not-allowed' }),
  ).toContain('già stata decisa')
})

test('a command that throws becomes a notice instead of an unhandled rejection', async () => {
  const onNotice = vi.fn()

  await runOrNotify(onNotice, () => Promise.reject(new Error('network')))

  expect(onNotice).toHaveBeenCalledWith(expect.stringContaining('riprova'))
})
