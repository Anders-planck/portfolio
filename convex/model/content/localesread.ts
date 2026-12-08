import type { Locale } from './locales'

/**
 * Locale fallback, one field at a time (pure): the copy shown comes from the
 * first asked locale that wrote each field, never from one whole record, so a
 * locale with only some fields written shows those and the rest come from the
 * next locale. A field saved empty counts as not written, so editing one
 * field of a locale never blanks the others. It remembers which locales the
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
export const isList = (list: readonly unknown[]) => list.length > 0
