'use node'

import { v } from 'convex/values'

import { internalAction } from './_generated/server'
import { executeRun } from './model/ai/runner'

/**
 * Asks the model for one suggestion (ADR 0006: a Node action running the AI
 * SDK). The row is `running`; the action writes its text into it as it
 * comes and ends it as `ready` or `failed`. All of it is in `model/ai/`.
 */
export const runSuggestion = internalAction({
  args: { suggestionId: v.id('aiSuggestions') },
  returns: v.null(),
  handler: async (ctx, { suggestionId }) => {
    await executeRun(ctx, suggestionId)
    return null
  },
})
