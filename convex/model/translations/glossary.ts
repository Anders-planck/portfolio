import { type Infer, v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { readReservedTermMatcher } from '../reserved/terms'
import { glossaryRuleValidator, MAX_GLOSSARY_TERMS } from './tables'

/** A glossary term is a word or a short phrase. */
export const MAX_GLOSSARY_TEXT_LENGTH = 80

export const glossaryEntryValidator = v.object({
  term: v.string(),
  rule: glossaryRuleValidator,
})
export type GlossaryEntry = Infer<typeof glossaryEntryValidator>

export const glossarySaveOutcomeValidator = v.union(
  v.object({ kind: v.literal('saved') }),
  v.object({
    kind: v.literal('refused'),
    reason: v.union(
      v.literal('empty-term'),
      v.literal('too-long'),
      v.literal('reserved-term'),
      v.literal('limit-reached'),
    ),
  }),
)
export type GlossarySaveOutcome = Infer<typeof glossarySaveOutcomeValidator>

function findGlossaryTerm(ctx: QueryCtx, term: string) {
  return ctx.db
    .query('glossaryTerms')
    .withIndex('by_term', (query) => query.eq('term', term))
    .unique()
}

/** Every term, alphabetical. */
export async function listGlossary(ctx: QueryCtx): Promise<GlossaryEntry[]> {
  const rows = await ctx.db.query('glossaryTerms').take(MAX_GLOSSARY_TERMS)
  return rows
    .map(({ term, rule }) => ({ term, rule }))
    .sort((first, second) => first.term.localeCompare(second.term))
}

function toTexts(entry: GlossaryEntry): string[] {
  return entry.rule.kind === 'keep'
    ? [entry.term]
    : [entry.term, entry.rule.en, entry.rule.fr, entry.rule.de]
}

/**
 * Adds a term or replaces its rule. The assistant reads the glossary before
 * every translation (ticket 14), so a reserved term in it would reach a
 * third party: it is refused like one in alt text (ADR 0009).
 */
export async function saveGlossaryTerm(
  ctx: MutationCtx,
  entry: GlossaryEntry,
  now: number,
): Promise<GlossarySaveOutcome> {
  const term = entry.term.trim()
  const texts = toTexts({ ...entry, term })
  if (term === '') {
    return { kind: 'refused', reason: 'empty-term' }
  }
  if (texts.some((text) => text.length > MAX_GLOSSARY_TEXT_LENGTH)) {
    return { kind: 'refused', reason: 'too-long' }
  }
  const matcher = await readReservedTermMatcher(ctx)
  if (texts.some((text) => matcher.hasTermIn(text))) {
    return { kind: 'refused', reason: 'reserved-term' }
  }
  const existing = await findGlossaryTerm(ctx, term)
  if (existing !== null) {
    await ctx.db.patch(existing._id, { rule: entry.rule, updatedAt: now })
    return { kind: 'saved' }
  }
  const count = (await ctx.db.query('glossaryTerms').take(MAX_GLOSSARY_TERMS))
    .length
  if (count >= MAX_GLOSSARY_TERMS) {
    return { kind: 'refused', reason: 'limit-reached' }
  }
  await ctx.db.insert('glossaryTerms', {
    term,
    rule: entry.rule,
    updatedAt: now,
  })
  return { kind: 'saved' }
}

/** Removes a term; removing one that is not there is fine (a retry). */
export async function removeGlossaryTerm(
  ctx: MutationCtx,
  term: string,
): Promise<void> {
  const existing = await findGlossaryTerm(ctx, term.trim())
  if (existing !== null) {
    await ctx.db.delete(existing._id)
  }
}
