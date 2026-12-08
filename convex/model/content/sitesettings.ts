import { type Infer, v } from 'convex/values'

import { localizedSlugValidator, MAX_LOCALIZED_SLUGS } from './localizedslug'

/**
 * Site settings collection (cms-navigazione): one document (`siteSettings/site`)
 * holding what the owner edits in "Navigazione e SEO": the main menu, which
 * locales the site serves, the redirects, and per locale the SEO of each page
 * (title, description, Open Graph image). Published like content (ADR 0003).
 */

/** The one site settings document. */
export const SITE_SETTINGS_KEY = 'site'

/** The sections of the main menu: Lavori, Note and Percorso (resolution 1). */
export const siteSectionValidator = v.union(
  v.literal('projects'),
  v.literal('notes'),
  v.literal('careerPath'),
)
export type SiteSection = Infer<typeof siteSectionValidator>

export const SITE_SECTIONS: readonly SiteSection[] =
  siteSectionValidator.members.map((member) => member.value)

export const redirectStatusValidator = v.union(v.literal(301), v.literal(302))
export type RedirectStatus = Infer<typeof redirectStatusValidator>

export const siteRedirectValidator = v.object({
  /** The old address, without a locale prefix: `/projects/:slug`. */
  from: v.string(),
  /** Where it goes: a site address, or an https address. */
  to: v.string(),
  status: redirectStatusValidator,
})
export type SiteRedirect = Infer<typeof siteRedirectValidator>

export const siteSettingsFieldsValidator = v.object({
  /** The menu in order; each section once. A hidden one stays out of header and footer. */
  menu: v.array(
    v.object({ section: siteSectionValidator, isVisible: v.boolean() }),
  ),
  /** The CV button on the right of the header. */
  isCvButtonVisible: v.boolean(),
  /** Which locales beyond Italian (always on) the site serves. */
  locales: v.object({
    en: v.boolean(),
    fr: v.boolean(),
    de: v.boolean(),
  }),
  redirects: v.array(siteRedirectValidator),
  /** The address of a project or a note in a language, where it differs. */
  localizedSlugs: v.array(localizedSlugValidator),
})
export type SiteSettingsFields = Infer<typeof siteSettingsFieldsValidator>

/**
 * What a stored row may hold: the same, except that settings saved before
 * per-language addresses lack `localizedSlugs`. `toSiteSettingsFields`
 * fills it in on every read, so nothing outside the store sees the old shape.
 */
export const storedSiteSettingsFieldsValidator = v.object({
  ...siteSettingsFieldsValidator.omit('localizedSlugs').fields,
  localizedSlugs: v.optional(v.array(localizedSlugValidator)),
})
export type StoredSiteSettingsFields = Infer<
  typeof storedSiteSettingsFieldsValidator
>

/** Stored settings with the defaults of what they lack. */
export function toSiteSettingsFields(
  stored: Omit<StoredSiteSettingsFields, 'localizedSlugs'> & {
    localizedSlugs?: SiteSettingsFields['localizedSlugs'] | undefined
  },
): SiteSettingsFields {
  return { ...stored, localizedSlugs: stored.localizedSlugs ?? [] }
}

/** The pages with SEO of their own; `project` and `note` are templates. */
export const seoPageValidator = v.union(
  v.literal('home'),
  v.literal('projects'),
  v.literal('careerPath'),
  v.literal('notes'),
  v.literal('project'),
  v.literal('note'),
  v.literal('notFound'),
)
export type SeoPage = Infer<typeof seoPageValidator>

export const SEO_PAGES: readonly SeoPage[] = seoPageValidator.members.map(
  (member) => member.value,
)

/** Pages whose title is a pattern around the document's own title. */
export const SEO_TEMPLATE_PAGES: readonly SeoPage[] = ['project', 'note']

/** The one placeholder a template title may hold: the document's title. */
export const SEO_TITLE_PLACEHOLDER = '{title}'

export const seoEntryValidator = v.object({
  /** Blank: the page keeps its built-in title. */
  title: v.string(),
  /** Blank: the page keeps its own description. */
  description: v.string(),
  /** The Open Graph image, a media id; null: none. */
  ogMediaId: v.union(v.string(), v.null()),
})
export type SeoEntry = Infer<typeof seoEntryValidator>

export const siteSettingsContentFieldsValidator = v.object({
  seo: v.object({
    home: seoEntryValidator,
    projects: seoEntryValidator,
    careerPath: seoEntryValidator,
    notes: seoEntryValidator,
    project: seoEntryValidator,
    note: seoEntryValidator,
    notFound: seoEntryValidator,
  }),
})
export type SiteSettingsContentFields = Infer<
  typeof siteSettingsContentFieldsValidator
>

/** Limits checked on save; the CMS reads them for its inputs. */
export const SITE_SETTINGS_LIMITS = {
  redirects: 200,
  redirectAddress: 300,
  seoTitle: 160,
  seoDescription: 400,
  mediaId: 64,
  /** Longest slug or key a draft holds; the rule is stricter. */
  slug: 120,
} as const

/** What a title and description should not pass to read well in results. */
export const SEO_ADVISED_LENGTH = { title: 70, description: 155 } as const

export const EMPTY_SEO_ENTRY: SeoEntry = {
  title: '',
  description: '',
  ogMediaId: null,
}

export const EMPTY_SITE_SETTINGS_FIELDS: SiteSettingsFields = {
  menu: SITE_SECTIONS.map((section) => ({ section, isVisible: true })),
  isCvButtonVisible: true,
  locales: { en: true, fr: true, de: true },
  redirects: [],
  localizedSlugs: [],
}

export const EMPTY_SITE_SETTINGS_CONTENT_FIELDS: SiteSettingsContentFields = {
  seo: {
    home: EMPTY_SEO_ENTRY,
    projects: EMPTY_SEO_ENTRY,
    careerPath: EMPTY_SEO_ENTRY,
    notes: EMPTY_SEO_ENTRY,
    project: EMPTY_SEO_ENTRY,
    note: EMPTY_SEO_ENTRY,
    notFound: EMPTY_SEO_ENTRY,
  },
}

/** The per-locale fields of a record that carries more (a snapshot entry). */
export function pickSiteSettingsContentFields(
  record: SiteSettingsContentFields,
): SiteSettingsContentFields {
  return { seo: record.seo }
}

/**
 * Whether the settings keep the limits saving checks (pure): at most 200
 * redirects, addresses and SEO texts not past their caps, the menu's
 * sections each once.
 */
export function areSiteSettingsFieldsInLimits(
  fields: Partial<SiteSettingsFields>,
): boolean {
  const { menu, redirects, localizedSlugs } = fields
  return [
    menu === undefined ||
      (menu.length === SITE_SECTIONS.length &&
        SITE_SECTIONS.every((section) =>
          menu.some((entry) => entry.section === section),
        )),
    redirects === undefined ||
      (redirects.length <= SITE_SETTINGS_LIMITS.redirects &&
        redirects.every(
          ({ from, to }) =>
            from.length <= SITE_SETTINGS_LIMITS.redirectAddress &&
            to.length <= SITE_SETTINGS_LIMITS.redirectAddress,
        )),
    localizedSlugs === undefined ||
      (localizedSlugs.length <= MAX_LOCALIZED_SLUGS &&
        localizedSlugs.every(
          ({ key, slug }) =>
            key.length <= SITE_SETTINGS_LIMITS.slug &&
            slug.length <= SITE_SETTINGS_LIMITS.slug,
        )),
  ].every(Boolean)
}

/** Whether every SEO text of a locale is within its cap (pure). */
export function isSiteSettingsContentInLimits(
  content: Partial<SiteSettingsContentFields>,
): boolean {
  return Object.values(content.seo ?? {}).every(
    ({ title, description, ogMediaId }) =>
      title.length <= SITE_SETTINGS_LIMITS.seoTitle &&
      description.length <= SITE_SETTINGS_LIMITS.seoDescription &&
      (ogMediaId ?? '').length <= SITE_SETTINGS_LIMITS.mediaId,
  )
}
