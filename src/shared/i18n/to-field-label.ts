import { CMS_FIELD_MESSAGES } from './cms-field-messages'

const { fieldNames: FIELD_NAMES } = CMS_FIELD_MESSAGES
const KEY_NAMES: Readonly<
  Record<string, Readonly<Record<string, string>> | undefined>
> = CMS_FIELD_MESSAGES.keyNames

type FieldName = keyof typeof FIELD_NAMES

function isFieldName(segment: string): segment is FieldName {
  return Object.hasOwn(FIELD_NAMES, segment)
}

/**
 * How the owner reads a field path (pure): `chapters.hero.title` is
 * "Capitolo · Hero · Titolo" and `stats.0.label` is "Numero · 1 · Etichetta".
 * A word with no name here (a key no list here knows) is shown as it is.
 */
export function toFieldLabel(field: string): string {
  const parts = field.split('.').map((segment, index, path) => {
    const keyName = KEY_NAMES[path[index - 1] ?? '']?.[segment]
    if (keyName !== undefined) {
      return keyName
    }
    if (/^\d+$/.test(segment)) {
      // A chapter shows the number Pagine gives it (`toChapterNumber`).
      return path[index - 1] === 'chapters'
        ? segment.padStart(2, '0')
        : String(Number(segment) + 1)
    }
    return isFieldName(segment) ? FIELD_NAMES[segment] : segment
  })
  return CMS_FIELD_MESSAGES.fieldPath(parts)
}
