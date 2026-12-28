import { type Infer, v } from 'convex/values'

import { type Locale, LOCALES, localeValidator } from '../content/locales'
import { isList } from '../content/localesread'
import type { Snapshot } from '../content/snapshot'

/**
 * What differs between two states of a document, field by field and locale
 * by locale (pure): what Pubblica shows before a publish and what Cronologia
 * shows between versions. It walks the snapshot as stored, so a new field or
 * collection is diffed without a change here. Paths name nested fields like
 * `links.0.href`, as the reserved-term rule does (`textfields.ts`). One
 * exception: a page's chapter copy is named by the chapter's place in
 * `fields.chapters`, in every locale.
 */

export const fieldChangeValidator = v.object({
  field: v.string(),
  /** Null for shared (non-localized) fields. */
  locale: v.union(localeValidator, v.null()),
  /** Null when the field was not written before. */
  before: v.union(v.string(), v.null()),
  /** Null when the field is not written after. */
  after: v.union(v.string(), v.null()),
})
export type FieldChange = Infer<typeof fieldChangeValidator>

type StoredValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly StoredValue[]
  | { readonly [name: string]: StoredValue }

/** Written fields by path; a blank text counts as not written. */
type WrittenFields = ReadonlyMap<string, string>

/**
 * The changes from `before` to `after`: shared fields first, then each
 * locale in site order. `before` is null for a document never published.
 */
export function toFieldChanges(
  before: Snapshot | null,
  after: Snapshot,
): FieldChange[] {
  const shared = toChanges(
    null,
    before === null ? EMPTY : toWrittenFields(before.fields),
    toWrittenFields(after.fields),
  )
  const localized = LOCALES.flatMap((locale) =>
    toChanges(
      locale,
      toWrittenFieldsInLocale(before, locale),
      toWrittenFieldsInLocale(after, locale),
    ),
  )
  return [...shared, ...localized]
}

const EMPTY: WrittenFields = new Map()

function toWrittenFieldsInLocale(
  snapshot: Snapshot | null,
  locale: Locale,
): WrittenFields {
  const record = snapshot?.content.find((entry) => entry.locale === locale)
  if (record === undefined) {
    return EMPTY
  }
  const fields = Object.fromEntries(
    Object.entries(record).filter(([field]) => field !== 'locale'),
  )
  return toWrittenFields(
    snapshot?.collection === 'page'
      ? { ...fields, chapters: toChaptersByPlace(snapshot, locale) }
      : fields,
  )
}

/**
 * A page's chapter copy by the chapter's place on the page, as Pagine
 * numbers it: a locale holds only the chapters it has copy for, so its own
 * positions do not say which chapter.
 */
function toChaptersByPlace(
  page: Extract<Snapshot, { collection: 'page' }>,
  locale: Locale,
) {
  const keys = page.fields.chapters.map((chapter) => chapter.key)
  const copies = page.content.find((entry) => entry.locale === locale)
  return Object.fromEntries(
    (copies?.chapters ?? []).map((copy) => {
      // Copy for a chapter the page lacks keeps its key: no place to take.
      const place = keys.indexOf(copy.chapterKey)
      return [place === -1 ? copy.chapterKey : String(place), copy]
    }),
  )
}

function toChanges(
  locale: Locale | null,
  before: WrittenFields,
  after: WrittenFields,
): FieldChange[] {
  const fields = [...new Set([...after.keys(), ...before.keys()])]
  return fields
    .map((field) => ({
      field,
      locale,
      before: before.get(field) ?? null,
      after: after.get(field) ?? null,
    }))
    .filter((change) => change.before !== change.after)
}

function toWrittenFields(value: StoredValue): WrittenFields {
  return new Map(toEntries('', value))
}

function hasList(value: StoredValue): boolean {
  if (Array.isArray(value)) {
    return true
  }
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).some(hasList)
  )
}

function holdsList(list: readonly StoredValue[]): boolean {
  return list.some(hasList)
}

function toEntries(path: string, value: StoredValue): [string, string][] {
  if (value === null || value === undefined) {
    return []
  }
  if (Array.isArray(value)) {
    const list: readonly StoredValue[] = value
    // A list of copy is one field, written only when every entry is (as on
    // the site). A list of records that hold lists (a page's chapters) is
    // not: each of its entries is walked, so its own lists decide.
    return holdsList(list) || isList(list)
      ? list.flatMap((entry, index) =>
          toEntries(
            path === '' ? String(index) : `${path}.${String(index)}`,
            entry,
          ),
        )
      : []
  }
  if (typeof value === 'object') {
    return Object.entries(value).flatMap(([name, entry]) =>
      toEntries(path === '' ? name : `${path}.${name}`, entry),
    )
  }
  const text = String(value)
  return text === '' ? [] : [[path, text]]
}
