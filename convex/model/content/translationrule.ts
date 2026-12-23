import { type Locale, LOCALES } from './locales'
import { type ProseField, toProseFieldsFromSnapshot } from './prose'
import type { Snapshot } from './snapshot'

/** Italian is the source every translation follows (PLAN: copy is Italian first). */
const SOURCE_LOCALE: Locale = 'it'

/** The field of a finding about a whole locale without content. */
export const WHOLE_LOCALE_FIELD = 'content'

/**
 * The translation-coverage rule (configurable in Regole, warns by default):
 * every locale has the document, and every prose field written in Italian
 * is written there too. A document with no Italian prose yet has nothing
 * to follow. Same finding shape as `rules.ts`, without importing it (see
 * `numeralrule.ts`).
 */
export function translationCoverageRule(snapshot: Snapshot) {
  const prose = toProseFieldsFromSnapshot(snapshot)
  const sourceFields = listWrittenFields(prose, SOURCE_LOCALE)
  if (sourceFields.length === 0) {
    return []
  }
  const contentLocales = new Set(snapshot.content.map(({ locale }) => locale))
  return LOCALES.filter((locale) => locale !== SOURCE_LOCALE).flatMap(
    (locale) => {
      if (!contentLocales.has(locale)) {
        return [toFinding(WHOLE_LOCALE_FIELD, locale, 'No translation yet')]
      }
      const written = new Set(listWrittenFields(prose, locale))
      return sourceFields
        .filter((field) => !written.has(field))
        .map((field) =>
          toFinding(field, locale, 'Written in Italian, empty here'),
        )
    },
  )
}

function listWrittenFields(prose: ProseField[], locale: Locale): string[] {
  const fields = prose
    .filter((entry) => entry.locale === locale && entry.text.trim() !== '')
    .map((entry) => entry.field)
  return [...new Set(fields)]
}

function toFinding(field: string, locale: Locale, message: string) {
  return {
    rule: 'translation-coverage' as const,
    severity: 'warn' as const,
    field,
    locale,
    message,
  }
}
