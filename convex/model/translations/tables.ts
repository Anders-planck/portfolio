import { defineTable } from 'convex/server'
import { type Infer, v } from 'convex/values'

import { localeValidator } from '../content/locales'
import { collectionValidator } from '../content/snapshot'
import { translationMarkValidator } from './status'

/**
 * The translation tables (README), spread into `convex/schema.ts`. They hold
 * what the owner said about translations, never the translations: those stay
 * in each document's own per-locale content.
 */

/** The most rows one read lists: (documents x locales) and glossary terms. */
export const MAX_MARK_ROWS = 2000
export const MAX_GLOSSARY_TERMS = 200

/** What the glossary says about a term: keep it, or how each language writes it. */
export const glossaryRuleValidator = v.union(
  v.object({ kind: v.literal('keep') }),
  v.object({
    kind: v.literal('translate'),
    en: v.string(),
    fr: v.string(),
    de: v.string(),
  }),
)
export type GlossaryRule = Infer<typeof glossaryRuleValidator>

export const TRANSLATION_TABLES = {
  /** The marks of one document in one locale (not Italian, the source). */
  translationMarks: defineTable({
    collection: collectionValidator,
    key: v.string(),
    locale: localeValidator,
    marks: v.array(translationMarkValidator),
    updatedAt: v.number(),
  }).index('by_document_and_locale', ['collection', 'key', 'locale']),

  /** The site's glossary: the assistant reads it before every translation. */
  glossaryTerms: defineTable({
    term: v.string(),
    rule: glossaryRuleValidator,
    updatedAt: v.number(),
  }).index('by_term', ['term']),
}
