import type { MutationCtx } from '../../_generated/server'
import type { GlossaryEntry } from './glossary'

/**
 * The glossary the `cms-traduzioni` mockup shows (PLAN → Seed content):
 * technical words left as they are, and the one term the site renames.
 */
export const SEED_GLOSSARY: readonly GlossaryEntry[] = [
  { term: 'diff', rule: { kind: 'keep' } },
  { term: 'worktree', rule: { kind: 'keep' } },
  { term: 'commit', rule: { kind: 'keep' } },
  { term: 'PR', rule: { kind: 'keep' } },
  {
    term: 'lastra',
    rule: { kind: 'translate', en: 'slab', fr: 'plaque', de: 'Platte' },
  },
]

/** Adds the seed glossary when there is none; owner edits are never undone. */
export async function seedGlossaryOnce(
  ctx: MutationCtx,
  now: number,
): Promise<void> {
  if ((await ctx.db.query('glossaryTerms').first()) !== null) {
    return
  }
  await Promise.all(
    SEED_GLOSSARY.map(({ term, rule }) =>
      ctx.db.insert('glossaryTerms', { term, rule, updatedAt: now }),
    ),
  )
}
