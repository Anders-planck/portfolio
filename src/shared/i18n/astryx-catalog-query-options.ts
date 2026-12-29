import { queryOptions } from '@tanstack/react-query'

import type { Locale } from './locale'

/** The Astryx locale tag of each site locale (its catalogs are named so). */
export const ASTRYX_LOCALE_TAGS: Record<Locale, string> = {
  it: 'it-IT',
  en: 'en',
  fr: 'fr-FR',
  de: 'de-DE',
}

type AstryxCatalog = Readonly<Record<string, string>>

/** A catalog with the overrides of the words it lacks; the overrides win. */
async function mergeCatalogWithOverrides(
  catalog: Promise<{ default: AstryxCatalog }>,
  overrides: Promise<AstryxCatalog>,
): Promise<AstryxCatalog> {
  const [loaded, loadedOverrides] = await Promise.all([catalog, overrides])
  return { ...loaded.default, ...loadedOverrides }
}

/**
 * Loads one catalog on demand, with its overrides, so a page ships only
 * the words of its own locale. English is built into Astryx, so it has
 * nothing to load.
 */
const ASTRYX_CATALOG_LOADERS: Record<
  Exclude<Locale, 'en'>,
  () => Promise<AstryxCatalog>
> = {
  it: () =>
    mergeCatalogWithOverrides(
      import('@astryxdesign/core/locales/it-IT.generated.js'),
      import('./astryx-italian-overrides').then(
        (table) => table.ASTRYX_ITALIAN_OVERRIDES,
      ),
    ),
  fr: () =>
    mergeCatalogWithOverrides(
      import('@astryxdesign/core/locales/fr-FR.generated.js'),
      import('./astryx-french-overrides').then(
        (table) => table.ASTRYX_FRENCH_OVERRIDES,
      ),
    ),
  de: () =>
    mergeCatalogWithOverrides(
      import('@astryxdesign/core/locales/de-DE.generated.js'),
      import('./astryx-german-overrides').then(
        (table) => table.ASTRYX_GERMAN_OVERRIDES,
      ),
    ),
}

/** The strings Astryx components show (menu toggles, labels) in a locale. */
export function astryxCatalogQueryOptions(locale: Locale) {
  return queryOptions({
    queryKey: ['astryx-catalog', locale],
    queryFn: async (): Promise<AstryxCatalog> =>
      locale === 'en' ? {} : ASTRYX_CATALOG_LOADERS[locale](),
    staleTime: 'static',
  })
}
