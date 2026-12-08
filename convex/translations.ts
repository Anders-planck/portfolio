import { v } from 'convex/values'

import { mutation, query } from './_generated/server'
import { documentRefValidator } from './model/content/snapshot'
import { requireOwner } from './model/owner'
import {
  readTranslationDocument,
  translationDocumentValidator,
} from './model/translations/document'
import {
  glossaryEntryValidator,
  glossarySaveOutcomeValidator,
  listGlossary,
  removeGlossaryTerm,
  saveGlossaryTerm,
} from './model/translations/glossary'
import {
  readTranslationOverview,
  translationLocaleValidator,
  translationOverviewValidator,
} from './model/translations/overview'
import {
  markTranslationsReviewed,
  translationReviewOutcomeValidator,
} from './model/translations/review'
import {
  saveTranslation,
  translationSaveOutcomeValidator,
} from './model/translations/save'

/**
 * Translations (ticket 13, README in `model/translations/`): the matrix of
 * every draft document by locale, side-by-side editing and the glossary.
 * Every function is the owner's (ADR 0005).
 */

export const getOverview = query({
  args: {},
  returns: translationOverviewValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readTranslationOverview(ctx)
  },
})

/** One document, Italian beside one locale. */
export const getDocument = query({
  args: { document: documentRefValidator, locale: translationLocaleValidator },
  returns: translationDocumentValidator,
  handler: async (ctx, { document, locale }) => {
    await requireOwner(ctx)
    return readTranslationDocument(ctx, document, locale)
  },
})

/** Live-saves one translated text; only that field of the locale changes. */
export const saveText = mutation({
  args: {
    document: documentRefValidator,
    locale: translationLocaleValidator,
    field: v.string(),
    text: v.string(),
    revision: v.number(),
  },
  returns: translationSaveOutcomeValidator,
  handler: async (ctx, request) => {
    await requireOwner(ctx)
    return saveTranslation(ctx, request, Date.now())
  },
})

/** Marks translations as reviewed against the Italian as it is now. */
export const markReviewed = mutation({
  args: {
    document: documentRefValidator,
    locale: translationLocaleValidator,
    fields: v.array(v.string()),
    revision: v.number(),
  },
  returns: translationReviewOutcomeValidator,
  handler: async (ctx, request) => {
    await requireOwner(ctx)
    return markTranslationsReviewed(ctx, request, Date.now())
  },
})

export const listGlossaryTerms = query({
  args: {},
  returns: v.array(glossaryEntryValidator),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return listGlossary(ctx)
  },
})

export const saveGlossaryEntry = mutation({
  args: glossaryEntryValidator.fields,
  returns: glossarySaveOutcomeValidator,
  handler: async (ctx, entry) => {
    await requireOwner(ctx)
    return saveGlossaryTerm(ctx, entry, Date.now())
  },
})

export const removeGlossaryEntry = mutation({
  args: { term: v.string() },
  returns: v.null(),
  handler: async (ctx, { term }) => {
    await requireOwner(ctx)
    await removeGlossaryTerm(ctx, term)
    return null
  },
})
