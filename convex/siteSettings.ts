import { v } from 'convex/values'

import { internal } from './_generated/api'
import { internalMutation, query, type QueryCtx } from './_generated/server'
import { localeValidator } from './model/content/locales'
import { readPublishedSnapshot } from './model/content/pointers'
import {
  SEO_ADVISED_LENGTH,
  SITE_SETTINGS_KEY,
  SITE_SETTINGS_LIMITS,
} from './model/content/sitesettings'
import { requireOwner } from './model/owner'
import { backfillReleasePage } from './model/sitesettings/backfillretired'
import { moveLocalizedSlugs } from './model/sitesettings/moveslugs'
import {
  publicSeoValidator,
  readOgImages,
  toPublicSeo,
} from './model/sitesettings/ogimage'
import {
  readRetiredSlugs,
  readServedSlugs,
} from './model/sitesettings/readslugs'
import {
  servedRedirectsValidator,
  servedSiteSettingsValidator,
  servedSlugsValidator,
  toServedRedirects,
  toServedSiteSettings,
} from './model/sitesettings/serve'

/**
 * The published site settings (ADR 0003): the menu, the locales the site
 * serves, the SEO of each page and the redirects. The settings are written
 * and published through the content store like every document; these
 * queries only read what is live, and fall back to the built-in defaults
 * before anything is published.
 */

async function readPublishedSiteSettings(ctx: QueryCtx) {
  const snapshot = await readPublishedSnapshot(ctx, {
    collection: 'siteSettings',
    key: SITE_SETTINGS_KEY,
  })
  return snapshot?.collection === 'siteSettings' ? snapshot : null
}

/** The menu, locales and SEO a page renders with, for the page's locale and its fallbacks. */
export const getPublished = query({
  args: { locales: v.array(localeValidator) },
  returns: v.object({
    ...servedSiteSettingsValidator.fields,
    seo: publicSeoValidator,
    /** Where a project or note has another address in a language, from its own copy. */
    slugs: servedSlugsValidator,
    /** Addresses a project or note had before: each goes to the current one. */
    retiredSlugs: servedSlugsValidator,
  }),
  handler: async (ctx, { locales }) => {
    const [locale] = locales
    if (locale === undefined) {
      throw new Error('Site settings need the page locale')
    }
    const snapshot = await readPublishedSiteSettings(ctx)
    const served = toServedSiteSettings(snapshot, locales)
    const images = await readOgImages(ctx, served.seo, locale)
    return {
      ...served,
      seo: toPublicSeo(served.seo, images),
      slugs: await readServedSlugs(ctx),
      retiredSlugs: await readRetiredSlugs(ctx),
    }
  },
})

/** The owner's redirects, applied before any page is matched. */
export const getRedirects = query({
  args: {},
  returns: servedRedirectsValidator,
  handler: async (ctx) =>
    toServedRedirects(await readPublishedSiteSettings(ctx)),
})

/** The locales the site serves, Italian included (also the sitemap's and hreflang's). */
export const getEnabledLocales = query({
  args: {},
  returns: v.array(localeValidator),
  handler: async (ctx) => {
    const snapshot = await readPublishedSiteSettings(ctx)
    return toServedSiteSettings(snapshot, ['it']).enabledLocales
  },
})

/** The limits the CMS inputs of Navigazione e SEO stay within. */
export const getEditorLimits = query({
  args: {},
  returns: v.object({
    redirects: v.number(),
    redirectAddress: v.number(),
    seoTitle: v.number(),
    seoDescription: v.number(),
    advisedTitle: v.number(),
    advisedDescription: v.number(),
    menuLabel: v.number(),
  }),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return {
      redirects: SITE_SETTINGS_LIMITS.redirects,
      redirectAddress: SITE_SETTINGS_LIMITS.redirectAddress,
      seoTitle: SITE_SETTINGS_LIMITS.seoTitle,
      seoDescription: SITE_SETTINGS_LIMITS.seoDescription,
      advisedTitle: SEO_ADVISED_LENGTH.title,
      advisedDescription: SEO_ADVISED_LENGTH.description,
      menuLabel: SITE_SETTINGS_LIMITS.menuLabel,
    }
  },
})

/**
 * One-time move of the per-language addresses ticket 16's first design kept
 * in the site settings into each project's and note's own copy (run it once
 * per deployment that held some, see OWNER-STEPS.md):
 * `bunx convex run siteSettings:moveSlugsIntoDocuments`. It can be run again.
 */
export const moveSlugsIntoDocuments = internalMutation({
  args: {},
  returns: v.object({ moved: v.number() }),
  handler: (ctx) => moveLocalizedSlugs(ctx),
})

/**
 * Records the addresses retired by releases published before they were
 * recorded as they happen: `bunx convex run siteSettings:backfillRetiredAddresses`.
 * It goes on page by page on its own, and can be run again.
 */
export const backfillRetiredAddresses = internalMutation({
  args: {
    pageSize: v.optional(v.number()),
    cursor: v.optional(v.string()),
    previousId: v.optional(v.id('releases')),
  },
  returns: v.null(),
  handler: async (ctx, { pageSize = 20, cursor, previousId }) => {
    const page = await backfillReleasePage(
      ctx,
      { numItems: pageSize, cursor: cursor ?? null },
      previousId ?? null,
    )
    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.siteSettings.backfillRetiredAddresses,
        {
          pageSize,
          cursor: page.cursor,
          ...(page.previousId === null ? {} : { previousId: page.previousId }),
        },
      )
    }
    return null
  },
})
