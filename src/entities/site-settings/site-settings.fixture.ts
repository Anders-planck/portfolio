import type {
  SiteSettingsContent,
  SiteSettingsFields,
  SiteSettingsLimits,
} from './site-settings-draft'

const EMPTY_SEO = { title: '', description: '', ogMediaId: null } as const

/** The site settings of a fresh site: every section visible, only Italian on. */
export const SITE_SETTINGS_FIELDS: SiteSettingsFields = {
  menu: [
    { section: 'projects', isVisible: true },
    { section: 'notes', isVisible: true },
    { section: 'careerPath', isVisible: false },
  ],
  isCvButtonVisible: true,
  keepsPageOnLanguageSwitch: true,
  isSitemapEnabled: true,
  isPersonDataEnabled: true,
  locales: { en: true, fr: false, de: false },
  redirects: [],
}

/** Blank SEO texts for every page, with `change` applied to some. */
export function createSeoContent(
  change: Partial<SiteSettingsContent['seo']> = {},
): SiteSettingsContent {
  return {
    labels: { projects: '', notes: '', careerPath: '', cv: '' },
    seo: {
      home: EMPTY_SEO,
      projects: EMPTY_SEO,
      careerPath: EMPTY_SEO,
      notes: EMPTY_SEO,
      project: EMPTY_SEO,
      note: EMPTY_SEO,
      notFound: EMPTY_SEO,
      ...change,
    },
  }
}

export const SITE_SETTINGS_CONTENT = createSeoContent()

export const SITE_SETTINGS_LIMITS: SiteSettingsLimits = {
  redirects: 200,
  redirectAddress: 300,
  seoTitle: 160,
  seoDescription: 400,
  advisedTitle: 70,
  advisedDescription: 155,
  menuLabel: 40,
}
