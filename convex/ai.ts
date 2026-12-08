import { v } from 'convex/values'

import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from './_generated/server'
import {
  acceptSuggestion,
  cancelSuggestion,
  decisionOutcomeValidator,
  rejectSuggestion,
  undoSuggestion,
} from './model/ai/decisions'
import { aiModeValidator } from './model/ai/modes'
import {
  aiStatusValidator,
  readAiStatus,
  readSuggestionsOfTarget,
  suggestionListValidator,
} from './model/ai/overview'
import { failRun, finishRun, recordProgress } from './model/ai/progress'
import { readRunInputs, runInputsValidator } from './model/ai/runinputs'
import {
  retrySuggestion,
  startOutcomeValidator,
  startSuggestion,
} from './model/ai/start'
import {
  suggestionFailureValidator,
  suggestionTargetValidator,
} from './model/ai/tables'
import { requireOwner } from './model/owner'

/**
 * The AI assistant (ticket 14, README in `model/ai/`, ADR 0006). Every
 * function the CMS calls is the owner's (ADR 0005); the internal ones are
 * what the running action reports back, so only the server can call them.
 * The model itself is asked in `aiRun.ts`.
 */

const usageValidator = v.object({
  inputTokens: v.number(),
  outputTokens: v.number(),
})

export const getStatus = query({
  args: {},
  returns: aiStatusValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readAiStatus(ctx, Date.now())
  },
})

/** The latest suggestions of one target, live: a running one grows as it is written. */
export const listSuggestions = query({
  args: { target: suggestionTargetValidator },
  returns: suggestionListValidator,
  handler: async (ctx, { target }) => {
    await requireOwner(ctx)
    return readSuggestionsOfTarget(ctx, target)
  },
})

export const start = mutation({
  args: { target: suggestionTargetValidator, mode: aiModeValidator },
  returns: startOutcomeValidator,
  handler: async (ctx, request) => {
    await requireOwner(ctx)
    return startSuggestion(ctx, request, Date.now())
  },
})

export const retry = mutation({
  args: { suggestionId: v.id('aiSuggestions') },
  returns: startOutcomeValidator,
  handler: async (ctx, { suggestionId }) => {
    await requireOwner(ctx)
    return retrySuggestion(ctx, suggestionId, Date.now())
  },
})

export const cancel = mutation({
  args: { suggestionId: v.id('aiSuggestions') },
  returns: decisionOutcomeValidator,
  handler: async (ctx, { suggestionId }) => {
    await requireOwner(ctx)
    return cancelSuggestion(ctx, suggestionId, Date.now())
  },
})

export const accept = mutation({
  args: { suggestionId: v.id('aiSuggestions') },
  returns: decisionOutcomeValidator,
  handler: async (ctx, { suggestionId }) => {
    await requireOwner(ctx)
    return acceptSuggestion(ctx, suggestionId, Date.now())
  },
})

export const reject = mutation({
  args: { suggestionId: v.id('aiSuggestions'), reason: v.string() },
  returns: decisionOutcomeValidator,
  handler: async (ctx, request) => {
    await requireOwner(ctx)
    return rejectSuggestion(ctx, request, Date.now())
  },
})

export const undo = mutation({
  args: { suggestionId: v.id('aiSuggestions') },
  returns: decisionOutcomeValidator,
  handler: async (ctx, { suggestionId }) => {
    await requireOwner(ctx)
    return undoSuggestion(ctx, suggestionId, Date.now())
  },
})

export const readRun = internalQuery({
  args: { suggestionId: v.id('aiSuggestions'), attempt: v.number() },
  returns: runInputsValidator,
  handler: (ctx, run) => readRunInputs(ctx, run),
})

/** The text written so far; answers whether the run should go on. */
export const saveProgress = internalMutation({
  args: {
    suggestionId: v.id('aiSuggestions'),
    attempt: v.number(),
    text: v.string(),
    rationale: v.string(),
  },
  returns: v.union(v.literal('continue'), v.literal('stop')),
  handler: (ctx, progress) => recordProgress(ctx, progress, Date.now()),
})

export const completeRun = internalMutation({
  args: {
    suggestionId: v.id('aiSuggestions'),
    attempt: v.number(),
    text: v.string(),
    rationale: v.string(),
    usage: usageValidator,
  },
  returns: v.null(),
  handler: async (ctx, completion) => {
    await finishRun(ctx, completion, Date.now())
    return null
  },
})

export const abandonRun = internalMutation({
  args: {
    suggestionId: v.id('aiSuggestions'),
    attempt: v.number(),
    failure: suggestionFailureValidator,
    usage: usageValidator,
  },
  returns: v.null(),
  handler: async (ctx, failure) => {
    await failRun(ctx, failure, Date.now())
    return null
  },
})
