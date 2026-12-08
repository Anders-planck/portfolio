import { type Infer, v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { recordActivity } from '../activity/log'
import { readReservedTermsSalt } from '../env'
import {
  createReservedTermMatcher,
  hashReservedTerm,
  NO_RESERVED_TERMS,
  type ReservedTermMatcher,
} from './matcher'
import { MAX_RESERVED_TERMS } from './tables'

/**
 * The owner's reserved terms (ADR 0009): added and removed by typing the
 * term, counted, matched. No read here returns a hash or a term.
 */

const refusedTermValidator = v.object({
  kind: v.literal('refused'),
  reason: v.union(
    v.literal('empty'),
    v.literal('too-short'),
    v.literal('too-many-words'),
  ),
})

export const termAddOutcomeValidator = v.union(
  v.object({ kind: v.literal('added') }),
  /** Adding a term twice (or a second spelling of it) changes nothing. */
  v.object({ kind: v.literal('already-present') }),
  v.object({ kind: v.literal('limit-reached') }),
  refusedTermValidator,
)
type TermAddOutcome = Infer<typeof termAddOutcomeValidator>

export const termRemoveOutcomeValidator = v.union(
  v.object({ kind: v.literal('removed') }),
  /** Not stored (or already removed): nothing to do. */
  v.object({ kind: v.literal('not-found') }),
  refusedTermValidator,
)
type TermRemoveOutcome = Infer<typeof termRemoveOutcomeValidator>

export async function addReservedTerm(
  ctx: MutationCtx,
  term: string,
  now: number,
): Promise<TermAddOutcome> {
  const outcome = hashReservedTerm(readReservedTermsSalt(), term)
  if (outcome.kind === 'refused') {
    return outcome
  }
  if ((await findStoredHash(ctx, outcome.hash)) !== null) {
    return { kind: 'already-present' }
  }
  if ((await countReservedTerms(ctx)) >= MAX_RESERVED_TERMS) {
    return { kind: 'limit-reached' }
  }
  await ctx.db.insert('reservedTermHashes', {
    hash: outcome.hash,
    createdAt: now,
  })
  await recordActivity(ctx, { kind: 'reserved-term-added' }, now)
  return { kind: 'added' }
}

export async function removeReservedTerm(
  ctx: MutationCtx,
  term: string,
  now: number,
): Promise<TermRemoveOutcome> {
  const outcome = hashReservedTerm(readReservedTermsSalt(), term)
  if (outcome.kind === 'refused') {
    return outcome
  }
  const stored = await findStoredHash(ctx, outcome.hash)
  if (stored === null) {
    return { kind: 'not-found' }
  }
  await ctx.db.delete(stored._id)
  await recordActivity(ctx, { kind: 'reserved-term-removed' }, now)
  return { kind: 'removed' }
}

export async function countReservedTerms(ctx: QueryCtx): Promise<number> {
  const stored = await ctx.db
    .query('reservedTermHashes')
    .take(MAX_RESERVED_TERMS)
  return stored.length
}

/**
 * The matcher of every stored term. With none stored it needs no salt, so a
 * deployment without terms (or without the salt yet) still publishes.
 */
export async function readReservedTermMatcher(
  ctx: QueryCtx,
): Promise<ReservedTermMatcher> {
  const stored = await ctx.db
    .query('reservedTermHashes')
    .take(MAX_RESERVED_TERMS)
  if (stored.length === 0) {
    return NO_RESERVED_TERMS
  }
  return createReservedTermMatcher(
    readReservedTermsSalt(),
    stored.map((entry) => entry.hash),
  )
}

function findStoredHash(ctx: QueryCtx, hash: string) {
  return ctx.db
    .query('reservedTermHashes')
    .withIndex('by_hash', (query) => query.eq('hash', hash))
    .unique()
}
