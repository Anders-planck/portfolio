import { type Infer, v } from 'convex/values'

import { type Locale, LOCALES, localeValidator } from '../content/locales'
import { LocalesRead } from '../content/localesread'
import {
  isSlug,
  type LocalizedSlug,
  localizedSlugValidator,
  toUsableLocalizedSlugs,
} from '../content/localizedslug'
import { findRedirectProblems } from '../content/redirectrule'
import {
  EMPTY_SITE_LABELS,
  EMPTY_SITE_SETTINGS_FIELDS,
  type SeoPage,
  SITE_SETTINGS_LIMITS,
  siteLabelsValidator,
  siteRedirectValidator,
  siteSectionValidator,
  type SiteSettingsFields,
} from '../content/sitesettings'
import type { SnapshotOf } from '../content/snapshot'
import { toLocalizedSlugsOfSnapshot } from '../content/snapshotslugs'

/**
 * What the site is served from the published site settings (pure): the menu
 * as visitors see it, the locales it serves, its SEO for one locale and the
 * redirects. Rules that matter for safety are checked again here, so a row
 * written past `publish` can never reach a page: a redirect list with any
 * problem is served empty.
 */

const servedSeoEntryValidator = v.object({
  /** Empty: the page keeps its built-in title. */
  title: v.string(),
  /** Empty: the page keeps its own description. */
  description: v.string(),
  /** The media id of the Open Graph image; null: none. */
  ogMediaId: v.union(v.string(), v.null()),
})
export type ServedSeoEntry = Infer<typeof servedSeoEntryValidator>

export const servedSiteSettingsValidator = v.object({
  /** The visible sections of the menu, in order. */
  menu: v.array(siteSectionValidator),
  isCvButtonVisible: v.boolean(),
  /** Whether the language menu keeps the reader on the same page. */
  keepsPageOnLanguageSwitch: v.boolean(),
  isSitemapEnabled: v.boolean(),
  isPersonDataEnabled: v.boolean(),
  /** The owner's menu words in the page's own locale; '' where built in. */
  labels: siteLabelsValidator,
  /** The locales served; Italian is always one. */
  enabledLocales: v.array(localeValidator),
  seo: v.object({
    home: servedSeoEntryValidator,
    projects: servedSeoEntryValidator,
    careerPath: servedSeoEntryValidator,
    notes: servedSeoEntryValidator,
    project: servedSeoEntryValidator,
    note: servedSeoEntryValidator,
    notFound: servedSeoEntryValidator,
  }),
})
export type ServedSiteSettings = Infer<typeof servedSiteSettingsValidator>

export const servedRedirectsValidator = v.array(siteRedirectValidator)
export const servedSlugsValidator = v.array(localizedSlugValidator)

type SiteSettingsSnapshot = SnapshotOf<'siteSettings'>

export function toEnabledLocales(
  locales: SiteSettingsFields['locales'],
): Locale[] {
  return LOCALES.filter((locale) => locale === 'it' || locales[locale])
}

function toServedSeoEntry(
  snapshot: SiteSettingsSnapshot | null,
  page: SeoPage,
  read: LocalesRead,
): ServedSeoEntry {
  const records = snapshot?.content ?? []
  const isWritten = (text: string) => text.trim() !== ''
  return {
    title: read.pick(
      records,
      (record) => record.seo[page].title,
      isWritten,
      '',
    ),
    description: read.pick(
      records,
      (record) => record.seo[page].description,
      isWritten,
      '',
    ),
    ogMediaId: read.pick(
      records,
      (record) => record.seo[page].ogMediaId,
      (mediaId) => mediaId !== null,
      null,
    ),
  }
}

/**
 * The settings for a page in the first of `locales`; each SEO text and image
 * falls back field by field to the next locale (English, then Italian), so a
 * half-translated page still has its title.
 */
export function toServedSiteSettings(
  snapshot: SiteSettingsSnapshot | null,
  locales: readonly Locale[],
): ServedSiteSettings {
  const fields = snapshot?.fields ?? EMPTY_SITE_SETTINGS_FIELDS
  const read = new LocalesRead(locales)
  const toEntry = (page: SeoPage) => toServedSeoEntry(snapshot, page, read)
  return {
    menu: fields.menu
      .filter(({ isVisible }) => isVisible)
      .map(({ section }) => section),
    isCvButtonVisible: fields.isCvButtonVisible,
    keepsPageOnLanguageSwitch: fields.keepsPageOnLanguageSwitch,
    isSitemapEnabled: fields.isSitemapEnabled,
    isPersonDataEnabled: fields.isPersonDataEnabled,
    // No fallback: every locale has its own built-in words.
    labels:
      snapshot?.content.find(({ locale }) => locale === locales[0])?.labels ??
      EMPTY_SITE_LABELS,
    enabledLocales: toEnabledLocales(fields.locales),
    seo: {
      home: toEntry('home'),
      projects: toEntry('projects'),
      careerPath: toEntry('careerPath'),
      notes: toEntry('notes'),
      project: toEntry('project'),
      note: toEntry('note'),
      notFound: toEntry('notFound'),
    },
  }
}

/**
 * The redirects the site applies: each one that keeps every rule. A row
 * written past `publish` that breaks a rule is left out on its own, so one
 * bad entry does not take the good ones down; a list over the limit is
 * served empty.
 */
export function toServedRedirects(
  snapshot: SiteSettingsSnapshot | null,
): Infer<typeof servedRedirectsValidator> {
  const redirects = snapshot?.fields.redirects ?? []
  if (redirects.length > SITE_SETTINGS_LIMITS.redirects) {
    return []
  }
  const problems = findRedirectProblems(redirects)
  return redirects.filter(
    (_, position) =>
      !problems.some(({ field }) =>
        field.startsWith(`redirects.${String(position)}.`),
      ),
  )
}

type ProjectSnapshot = SnapshotOf<'project'>
type NoteSnapshot = SnapshotOf<'note'>

/**
 * The addresses projects and notes have per language, read from each
 * document's own copy (`seoSlug`): the usable entries only. A hidden
 * project has none, and a slug that is another document's own address
 * (a project's key, a note's slug) is left out, so a row written past
 * `publish` can never make two pages share an address.
 */
export function toServedSlugs(
  projects: readonly ProjectSnapshot[],
  notes: readonly NoteSnapshot[],
): Infer<typeof servedSlugsValidator> {
  const shown = projects.filter(({ fields }) => !fields.isHidden)
  const entries = [
    ...shown.flatMap(toLocalizedSlugsOfSnapshot),
    ...notes.flatMap(toLocalizedSlugsOfSnapshot),
  ]
  const ownAddresses = [
    ...shown.map(({ key }) => ({ kind: 'project', address: key })),
    ...notes.map(({ fields }) => ({ kind: 'note', address: fields.slug })),
  ]
  return toUsableLocalizedSlugs(entries).filter(
    ({ kind, key, slug }) =>
      slug === key ||
      !ownAddresses.some((own) => own.kind === kind && own.address === slug),
  )
}

/** The addresses a live document has right now, and the ones that are its own. */
function toTakenAddresses(
  projects: readonly ProjectSnapshot[],
  notes: readonly NoteSnapshot[],
) {
  return [
    ...projects
      .filter(({ fields }) => !fields.isHidden)
      .map(({ key }) => ({ kind: 'project', address: key })),
    ...notes.map(({ fields }) => ({ kind: 'note', address: fields.slug })),
    ...toServedSlugs(projects, notes).map(({ kind, slug }) => ({
      kind,
      address: slug,
    })),
  ]
}

/** What an older version of a live document held, under the live document's key. */
function toPastEntries(
  snapshot: ProjectSnapshot | NoteSnapshot,
  liveKeys: ReadonlyMap<string, string>,
): LocalizedSlug[] {
  const liveKey = liveKeys.get(`${snapshot.collection}:${snapshot.key}`)
  return liveKey === undefined
    ? []
    : toLocalizedSlugsOfSnapshot(snapshot).map((entry) => ({
        ...entry,
        key: liveKey,
      }))
}

/**
 * The addresses that live projects and notes had in earlier versions and no
 * longer have (pure): each is served as a 301 to the document's current
 * address, so a link that was shared never turns into a 404 when the owner
 * renames a slug. An address is left out when it is malformed, when a live
 * document holds it now (or it is a live document's own key), and when the
 * document is no longer live. `history` holds the earlier versions of any
 * documents, live ones among them.
 */
export function toRetiredSlugs(
  projects: readonly ProjectSnapshot[],
  notes: readonly NoteSnapshot[],
  history: readonly (ProjectSnapshot | NoteSnapshot)[],
): LocalizedSlug[] {
  const taken = toTakenAddresses(projects, notes)
  const liveKeys = new Map<string, string>([
    ...projects
      .filter(({ fields }) => !fields.isHidden)
      .map(({ key }): [string, string] => [`project:${key}`, key]),
    ...notes.map(({ key, fields }): [string, string] => [
      `note:${key}`,
      fields.slug,
    ]),
  ])
  const seen = new Set<string>()
  return history
    .flatMap((snapshot) => toPastEntries(snapshot, liveKeys))
    .filter((entry) => {
      const id = `${entry.kind}:${entry.key}:${entry.locale}:${entry.slug}`
      const isNew = !seen.has(id)
      seen.add(id)
      return (
        isNew &&
        isSlug(entry.slug) &&
        !taken.some(
          ({ kind, address }) => kind === entry.kind && address === entry.slug,
        )
      )
    })
}
