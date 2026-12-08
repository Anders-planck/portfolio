import { v } from 'convex/values'

import { query, type QueryCtx } from './_generated/server'
import { localeValidator } from './model/content/locales'
import {
  MAX_LOCALIZED_SLUGS,
  MAX_SLUG_LENGTH,
} from './model/content/localizedslug'
import { readPublishedSnapshot } from './model/content/pointers'
import {
  SEO_ADVISED_LENGTH,
  SITE_SETTINGS_KEY,
  SITE_SETTINGS_LIMITS,
  siteSectionValidator,
} from './model/content/sitesettings'
import { requireOwner } from './model/owner'
import {
  publicSeoValidator,
  readOgImages,
  toPublicSeo,
} from './model/sitesettings/ogimage'
import {
  servedRedirectsValidator,
  servedSlugsValidator,
  toServedSlugs,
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
    menu: v.array(siteSectionValidator),
    isCvButtonVisible: v.boolean(),
    enabledLocales: v.array(localeValidator),
    seo: publicSeoValidator,
  }),
  handler: async (ctx, { locales }) => {
    const [locale] = locales
    if (locale === undefined) {
      throw new Error('Site settings need the page locale')
    }
    const served = toServedSiteSettings(
      await readPublishedSiteSettings(ctx),
      locales,
    )
    const images = await readOgImages(ctx, served.seo, locale)
    return { ...served, seo: toPublicSeo(served.seo, images) }
  },
})

/** The redirects the site applies to an address no page claims. */
export const getRedirects = query({
  args: {},
  returns: servedRedirectsValidator,
  handler: async (ctx) =>
    toServedRedirects(await readPublishedSiteSettings(ctx)),
})

/** The address projects and notes have in each language, where it differs. */
export const getSlugs = query({
  args: {},
  returns: servedSlugsValidator,
  handler: async (ctx) => toServedSlugs(await readPublishedSiteSettings(ctx)),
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
    slugs: v.number(),
    slugLength: v.number(),
    seoTitle: v.number(),
    seoDescription: v.number(),
    advisedTitle: v.number(),
    advisedDescription: v.number(),
  }),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return {
      redirects: SITE_SETTINGS_LIMITS.redirects,
      redirectAddress: SITE_SETTINGS_LIMITS.redirectAddress,
      slugs: MAX_LOCALIZED_SLUGS,
      slugLength: MAX_SLUG_LENGTH,
      seoTitle: SITE_SETTINGS_LIMITS.seoTitle,
      seoDescription: SITE_SETTINGS_LIMITS.seoDescription,
      advisedTitle: SEO_ADVISED_LENGTH.title,
      advisedDescription: SEO_ADVISED_LENGTH.description,
    }
  },
})
