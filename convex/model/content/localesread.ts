import type { Locale } from './locales'

/**
 * Locale fallback, one field at a time (pure): the copy shown comes from the
 * first asked locale that wrote each field, never from one whole record, so a
 * locale with only some fields written shows those and the rest come from the
 * next locale. A field saved empty counts as not written, so editing one
 * field of a locale never blanks the others. A list is one field, written
 * only when every entry is (`isList`). It remembers which locales the
 * shown fields came from, so a page can say when part of it is a fallback.
 */
export class LocalesRead {
  private readonly used = new Set<Locale>()
  private readonly asked: readonly Locale[]

  constructor(asked: readonly Locale[]) {
    this.asked = asked
  }

  /**
   * The value of the first asked locale whose record has the field written,
   * or `empty` when no asked locale wrote it. Records the locale it came from.
   */
  pick<LocaleRecord extends { locale: Locale }, FieldValue>(
    records: readonly LocaleRecord[],
    read: (record: LocaleRecord) => FieldValue,
    isWritten: (value: FieldValue) => boolean,
    empty: FieldValue,
  ): FieldValue {
    for (const locale of this.asked) {
      const record = records.find((entry) => entry.locale === locale)
      if (record !== undefined && isWritten(read(record))) {
        this.used.add(locale)
        return read(record)
      }
    }
    return empty
  }

  /** The least preferred asked locale that gave something: the one to name. */
  get shown(): Locale | null {
    return (
      [...this.asked].reverse().find((locale) => this.used.has(locale)) ?? null
    )
  }
}

export const isText = (text: string) => text.trim() !== ''

/** Properties of a list entry that are addresses, not copy to translate. */
const ADDRESS_PROPERTIES = ['href', 'chapterKey', 'faceKey']

function hasBlankText(value: unknown): boolean {
  if (typeof value === 'string') {
    return value.trim() === ''
  }
  if (Array.isArray(value)) {
    return value.some(hasBlankText)
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).some(
      ([name, entry]) =>
        !ADDRESS_PROPERTIES.includes(name) && hasBlankText(entry),
    )
  }
  return false
}

/**
 * A list counts as written only when it has entries and every entry has all
 * its text. A list is picked whole (positions are the list's meaning), and
 * saving one entry of a locale creates the entries before it blank, so a
 * list with a blank entry is a list still being translated: the next asked
 * locale shows its whole list until this one is complete.
 */
export const isList = (list: readonly unknown[]) =>
  list.length > 0 && !list.some(hasBlankText)
