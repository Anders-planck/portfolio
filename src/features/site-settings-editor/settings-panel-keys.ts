import type { SeoPageKey } from '../../entities/site-settings/site-settings-draft'
import { SEO_PAGES } from './seo-types'

export const SITE_PANELS = ['languages', 'redirects', 'indexing'] as const

/** What the panel shows: a page's SEO, or a section of the site. */
export type SettingsPanelKey = SeoPageKey | (typeof SITE_PANELS)[number]

/** The panels in the order of the rows, as the buttons at the foot walk them. */
export const SETTINGS_PANELS: readonly SettingsPanelKey[] = [
  ...SEO_PAGES,
  ...SITE_PANELS,
]

export function toSeoPage(
  key: SettingsPanelKey | null,
): SeoPageKey | undefined {
  return SEO_PAGES.find((page) => page === key)
}
