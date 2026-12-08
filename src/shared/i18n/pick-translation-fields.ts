import type { Locale } from './locale'
import { toFallbackLocales } from './pick-translation'

/**
 * A part of a translation that is written, or not, as a whole: the keys it
 * holds and whether a translation has written it.
 */
export interface TranslationFieldGroup<
  Translation extends { locale: Locale },
  Name extends string,
> {
  name: Name
  keys: readonly (keyof Translation)[]
  isWritten: (translation: Translation) => boolean
}

/** What a page shows: the fields as picked, and where each group came from. */
export type PickedFields<
  Translation extends { locale: Locale },
  Name extends string,
> =
  | {
      kind: 'requested' | 'fallback'
      /** The least preferred locale any shown group came from. */
      locale: Locale
      content: Translation
      /** The locale a group of the content came from; null if nobody wrote it. */
      toGroupLocale: (name: Name) => Locale | null
    }
  | { kind: 'missing' }

/**
 * Picks a page's text one group at a time (never one whole record): each
 * group comes from the first locale (the requested one, then English, then
 * Italian) that wrote it, so a translation with only some fields written
 * shows those and the rest fall back (user story 19). The result is a
 * fallback, and the page shows its notice, whenever any group fell back.
 * With nothing written in any of those locales it is missing.
 */
export function pickTranslationFields<
  Translation extends { locale: Locale },
  Name extends string,
>(
  translations: readonly Translation[],
  requestedLocale: Locale,
  groups: readonly TranslationFieldGroup<Translation, Name>[],
): PickedFields<Translation, Name> {
  const asked = [requestedLocale, ...toFallbackLocales(requestedLocale)]
  const askedTranslations = asked.flatMap((locale) =>
    translations.filter((translation) => translation.locale === locale),
  )
  const [base] = askedTranslations
  if (base === undefined) {
    return { kind: 'missing' }
  }
  const sources = groups.map((group) => ({
    group,
    source: askedTranslations.find((translation) =>
      group.isWritten(translation),
    ),
  }))
  const content = sources.reduce<Translation>(
    (picked, { group, source }) =>
      source === undefined
        ? picked
        : {
            ...picked,
            ...Object.fromEntries(group.keys.map((key) => [key, source[key]])),
          },
    base,
  )
  const usedLocales = sources.flatMap(({ source }) =>
    source === undefined ? [] : [source.locale],
  )
  const shown = [...asked]
    .reverse()
    .find((locale) => usedLocales.includes(locale))
  if (shown === undefined) {
    return { kind: 'missing' }
  }
  const toGroupLocale = (name: Name) =>
    sources.find(({ group }) => group.name === name)?.source?.locale ?? null
  return {
    kind: shown === requestedLocale ? 'requested' : 'fallback',
    locale: shown,
    content: { ...content, locale: shown },
    toGroupLocale,
  }
}
