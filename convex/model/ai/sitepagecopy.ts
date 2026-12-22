import type { Locale } from '../content/locales'
import type { SeoPage } from '../content/sitesettings'
import type { Collection, Snapshot } from '../content/snapshot'
import { SOURCE_LOCALE, toTranslationFields } from '../translations/fields'

/**
 * What a page of the site says, for the SEO of "Navigazione e SEO" (pure):
 * the published words the assistant writes its title and description from.
 */

/** The documents a page shows and which of their texts describe it. */
export const PAGE_SOURCES: Partial<
  Record<SeoPage, { collection: Collection; fields: readonly string[] }>
> = {
  home: {
    collection: 'profile',
    fields: ['titleLine1', 'titleLine2', 'subtitle'],
  },
  projects: { collection: 'project', fields: ['title', 'line', 'subtitle'] },
  careerPath: { collection: 'milestone', fields: ['title'] },
  notes: { collection: 'note', fields: ['title', 'summary'] },
}

/** A reserved or hidden project's words never leave the site (ADR 0006). */
function isShared(snapshot: Snapshot): boolean {
  return (
    snapshot.collection !== 'project' ||
    (snapshot.fields.visibility !== 'reserved' && !snapshot.fields.isHidden)
  )
}

export function toSitePageCopy(
  page: SeoPage,
  published: readonly Snapshot[],
  locale: Locale,
): string {
  const fields = PAGE_SOURCES[page]?.fields ?? []
  return published
    .filter(isShared)
    .flatMap((snapshot) => {
      const own = toTranslationFields(snapshot, locale)
      const italian = toTranslationFields(snapshot, SOURCE_LOCALE)
      const read = (texts: typeof own, name: string) =>
        texts.find(({ field }) => field === name)?.text.trim() ?? ''
      return fields.map((name) => read(own, name) || read(italian, name))
    })
    .filter((text) => text !== '')
    .join('\n')
}
