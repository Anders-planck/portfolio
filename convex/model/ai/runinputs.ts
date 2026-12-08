import { type Infer, v } from 'convex/values'

import type { Id } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'
import { readMediaStorageSettings } from '../env'
import { toPublicObjectUrl } from '../media/storage'
import { readReservedTermMatcher } from '../reserved/terms'
import { listGlossary } from '../translations/glossary'
import { AI_MODE_SPECS, aiModelValidator } from './modes'
import { buildPrompt, selectGlossaryForPrompt } from './prompt'

/**
 * What the action needs to run one suggestion, read in one query: the
 * prompt (with the glossary, checked against the reserved terms again), the
 * model and the caps. It says `skip` for a suggestion that is not running,
 * so a cancelled run never starts.
 */

export const runInputsValidator = v.union(
  v.object({ kind: v.literal('skip') }),
  v.object({
    kind: v.literal('run'),
    model: aiModelValidator,
    maxOutputTokens: v.number(),
    system: v.string(),
    user: v.string(),
    imageUrl: v.union(v.string(), v.null()),
  }),
)
export type RunInputs = Infer<typeof runInputsValidator>

export async function readRunInputs(
  ctx: QueryCtx,
  run: { suggestionId: Id<'aiSuggestions'>; attempt: number },
): Promise<RunInputs> {
  const row = await ctx.db.get(run.suggestionId)
  if (row?.status !== 'running' || row.attempt !== run.attempt) {
    return { kind: 'skip' }
  }
  const matcher = await readReservedTermMatcher(ctx)
  const glossary = selectGlossaryForPrompt(await listGlossary(ctx), (text) =>
    matcher.hasTermIn(text),
  )
  const { system, user } = buildPrompt({
    mode: row.mode,
    locale: row.target.locale,
    source: row.source,
    before: row.before,
    glossary,
  })
  const storage = readMediaStorageSettings()
  const media =
    row.target.kind === 'media-alt'
      ? await ctx.db.get(row.target.mediaId)
      : null
  return {
    kind: 'run',
    model: row.model,
    maxOutputTokens: AI_MODE_SPECS[row.mode].maxOutputTokens,
    system,
    user,
    imageUrl:
      storage === null || media === null
        ? null
        : toPublicObjectUrl(storage.publicOrigin, media.objectKey),
  }
}
