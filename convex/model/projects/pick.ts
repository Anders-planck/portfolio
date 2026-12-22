import type { Locale } from '../content/locales'
import { isList, isText } from '../content/localesread'
import {
  EMPTY_PROJECT_CONTENT_FIELDS,
  type ProjectContentFields,
} from '../content/project'

/** The copy a page shows: a slug is an address, never a fallback text. */
type ShownContentFields = Omit<ProjectContentFields, 'seoSlug'>

type ContentRecord = ShownContentFields & { locale: Locale }

function isWritten(value: string | readonly (string | object)[]): boolean {
  return typeof value === 'string' ? isText(value) : isList(value)
}

/**
 * A project's copy with every field taken from the first asked locale that
 * wrote it (pure): an `en` record with only a title shows that title and
 * the other fields in Italian. `usedLocales` are the locales the shown
 * fields actually came from, in asked order, so the page can say when part
 * of it is a fallback. A field no locale wrote is empty.
 */
export function pickProjectContent(
  records: readonly ContentRecord[],
  locales: readonly Locale[],
): { content: ShownContentFields; usedLocales: Locale[] } {
  const used = new Set<Locale>()
  const pick = <Key extends keyof ShownContentFields>(
    key: Key,
  ): ShownContentFields[Key] => {
    for (const locale of locales) {
      const record = records.find((entry) => entry.locale === locale)
      if (record !== undefined && isWritten(record[key])) {
        used.add(locale)
        return record[key]
      }
    }
    return EMPTY_PROJECT_CONTENT_FIELDS[key]
  }
  const content: ShownContentFields = {
    title: pick('title'),
    line: pick('line'),
    proof: pick('proof'),
    subtitle: pick('subtitle'),
    whenText: pick('whenText'),
    sourceText: pick('sourceText'),
    stats: pick('stats'),
    problemTitle: pick('problemTitle'),
    problem: pick('problem'),
    architecture: pick('architecture'),
    architectureNote: pick('architectureNote'),
    aiProduct: pick('aiProduct'),
    aiDev: pick('aiDev'),
    aiShareLabel: pick('aiShareLabel'),
    limits: pick('limits'),
    learned: pick('learned'),
    seoTitle: pick('seoTitle'),
    seoDescription: pick('seoDescription'),
  }
  return { content, usedLocales: locales.filter((locale) => used.has(locale)) }
}
