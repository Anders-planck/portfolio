import type { Messages } from '../../shared/i18n/messages'

/** A top-level section of the site, as the header and footer link it. */
export interface SiteSection {
  /** Path without the locale prefix. */
  path: string
  labelKey: keyof Pick<Messages['navigation'], 'work' | 'notes' | 'careerPath'>
}

/** Lavori: the 404 page sends readers there too. */
export const WORK_PATH = '/lavori'

/** The sections the owner can order and hide in the CMS (Navigazione). */
export type SiteSectionKey = 'projects' | 'notes' | 'careerPath'

const SECTION_BY_KEY: Record<SiteSectionKey, SiteSection> = {
  projects: { path: WORK_PATH, labelKey: 'work' },
  notes: { path: '/note', labelKey: 'notes' },
  careerPath: { path: '/percorso', labelKey: 'careerPath' },
}

/**
 * The sections the header and footer link, in the published order and
 * without the hidden ones (resolution 1: Lavori, Note, Percorso as built).
 */
export function toVisibleSections(
  menu: readonly SiteSectionKey[],
): SiteSection[] {
  return menu.map((key) => SECTION_BY_KEY[key])
}

/** Whether the page on screen is the section or one of its pages. */
export function isInSection(
  unprefixedPathname: string,
  sectionPath: string,
): boolean {
  return (
    unprefixedPathname === sectionPath ||
    unprefixedPathname.startsWith(`${sectionPath}/`)
  )
}
