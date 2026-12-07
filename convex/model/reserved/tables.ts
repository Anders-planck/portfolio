import { defineTable } from 'convex/server'
import { v } from 'convex/values'

/**
 * The reserved-term table (ADR 0009), spread into `convex/schema.ts`. It
 * holds hashes only, and no public function returns them: the CMS gets a
 * count.
 */

/** The most terms the owner can store; each one is hashed on every check. */
export const MAX_RESERVED_TERMS = 200

export const RESERVED_TABLES = {
  reservedTermHashes: defineTable({
    /** HMAC-SHA256 hex of the term's normalized form (`matcher.ts`). */
    hash: v.string(),
    createdAt: v.number(),
  }).index('by_hash', ['hash']),
}
