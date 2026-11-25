import type { Locale } from './locales'

/**
 * A live-save edit to one locale of a document whose per-locale content sits
 * in its draft row: the edited fields win, the rest stays; a locale saved for
 * the first time starts from `empty` (pure).
 */
export function applyLocaleEdit<Content extends object>(
  records: readonly (Content & { locale: Locale })[],
  edit: { locale: Locale; content: Partial<Content> },
  empty: Content,
): (Content & { locale: Locale })[] {
  const current = records.find((record) => record.locale === edit.locale)
  const edited = { ...empty, ...current, ...edit.content, locale: edit.locale }
  return current === undefined
    ? [...records, edited]
    : records.map((record) => (record === current ? edited : record))
}
