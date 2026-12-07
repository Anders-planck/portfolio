import type { FieldText } from '../reserved/matcher'
import type { Snapshot } from './snapshot'

/**
 * Every text of a document (pure): prose and also slugs, addresses, keys
 * and Markdown as written, which the reserved-term rule reads (ADR 0009).
 * It walks the snapshot as stored, so a new field or collection is read
 * without a change here. Paths name nested fields like `links.0.href`.
 */

type StoredValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly StoredValue[]
  | { readonly [name: string]: StoredValue }

export function toTextFieldsFromSnapshot(snapshot: Snapshot): FieldText[] {
  const shared = toTextsFromValue('', snapshot.fields).map((text) => ({
    ...text,
    locale: null,
  }))
  const localized = snapshot.content.flatMap(({ locale, ...record }) =>
    toTextsFromValue('', record).map((text) => ({ ...text, locale })),
  )
  return [...shared, ...localized]
}

function toTextsFromValue(
  path: string,
  value: StoredValue,
): { field: string; text: string }[] {
  if (typeof value === 'string') {
    return [{ field: path, text: value }]
  }
  if (typeof value !== 'object' || value === null) {
    return []
  }
  // Arrays too: their entries are keyed by position.
  return Object.entries(value).flatMap(([name, entry]) =>
    toTextsFromValue(path === '' ? name : `${path}.${name}`, entry),
  )
}
