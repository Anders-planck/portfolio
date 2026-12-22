import { type Infer, v } from 'convex/values'

import { localizedSlugValidator } from './localizedslug'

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
  /** Where it goes: a path of this site, never another one (`redirectrule.ts`). */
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
  /**
   * Whether the language menu keeps the reader on the same page (the
   * default) or takes them to the home page of the language.
   */
  keepsPageOnLanguageSwitch: v.boolean(),
  /** Whether `/sitemap.xml` answers and robots.txt names it (default on). */
  isSitemapEnabled: v.boolean(),
  /** Whether Home carries the Person structured data (default on). */
  isPersonDataEnabled: v.boolean(),
})
export type SiteSettingsFields = Infer<typeof siteSettingsFieldsValidator>

/**
 * What a stored row may hold: the same, plus the `localizedSlugs` settings
 * saved by ticket 16's first design hold. Addresses now live in each
 * project's and note's own copy (`seoSlug`), so `toSiteSettingsFields`
 * drops the old field on every read and `moveLocalizedSlugs` (see
 * `model/sitesettings/moveslugs.ts`) moves its entries there.
 */
export const storedSiteSettingsFieldsValidator = v.object({
  ...siteSettingsFieldsValidator.fields,
  /** Absent on rows saved before the setting: it reads as on. */
  keepsPageOnLanguageSwitch: v.optional(v.boolean()),
  /** Absent on rows saved before the switches: they read as on. */
  isSitemapEnabled: v.optional(v.boolean()),
  isPersonDataEnabled: v.optional(v.boolean()),
  localizedSlugs: v.optional(v.array(localizedSlugValidator)),
})
export type StoredSiteSettingsFields = Infer<
  typeof storedSiteSettingsFieldsValidator
>

/** Stored settings as served: the fields that still exist, nothing of the old addresses. */
export function toSiteSettingsFields(
  stored: StoredSiteSettingsFields,
): SiteSettingsFields {
  const { menu, isCvButtonVisible, locales, redirects } = stored
  return {
    menu,
    isCvButtonVisible,
    locales,
    redirects,
    keepsPageOnLanguageSwitch: stored.keepsPageOnLanguageSwitch ?? true,
    isSitemapEnabled: stored.isSitemapEnabled ?? true,
    isPersonDataEnabled: stored.isPersonDataEnabled ?? true,
  }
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

/**
 * The owner's words for the menu sections and the CV button, in one locale.
 * Blank: the site's built-in word of that locale.
 */
export const siteLabelsValidator = v.object({
  projects: v.string(),
  notes: v.string(),
  careerPath: v.string(),
  cv: v.string(),
})
export type SiteLabels = Infer<typeof siteLabelsValidator>

export const EMPTY_SITE_LABELS: SiteLabels = {
  projects: '',
  notes: '',
  careerPath: '',
  cv: '',
}

export const siteSettingsContentFieldsValidator = v.object({
  /** Absent on rows saved before the labels could be written. */
  labels: v.optional(siteLabelsValidator),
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
  menuLabel: 40,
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
  keepsPageOnLanguageSwitch: true,
  isSitemapEnabled: true,
  isPersonDataEnabled: true,
  locales: { en: true, fr: true, de: true },
  redirects: [],
}

export const EMPTY_SITE_SETTINGS_CONTENT_FIELDS: SiteSettingsContentFields = {
  labels: EMPTY_SITE_LABELS,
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
  return { labels: record.labels ?? EMPTY_SITE_LABELS, seo: record.seo }
}

/**
 * Whether the settings keep the limits saving checks (pure): at most 200
 * redirects, addresses and SEO texts not past their caps, the menu's
 * sections each once.
 */
export function areSiteSettingsFieldsInLimits(
  fields: Partial<SiteSettingsFields>,
): boolean {
  const { menu, redirects } = fields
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
  ].every(Boolean)
}

/** Whether every label and SEO text of a locale is within its cap (pure). */
export function isSiteSettingsContentInLimits(
  content: Partial<SiteSettingsContentFields>,
): boolean {
  const areLabelsInLimits = Object.values(content.labels ?? {}).every(
    (label) => label.length <= SITE_SETTINGS_LIMITS.menuLabel,
  )
  const isSeoInLimits = Object.values(content.seo ?? {}).every(
    ({ title, description, ogMediaId }) =>
      title.length <= SITE_SETTINGS_LIMITS.seoTitle &&
      description.length <= SITE_SETTINGS_LIMITS.seoDescription &&
      (ogMediaId ?? '').length <= SITE_SETTINGS_LIMITS.mediaId,
  )
  return areLabelsInLimits && isSeoInLimits
}
