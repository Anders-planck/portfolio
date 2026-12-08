import { TRANSLATIONS_MESSAGES } from './translations-messages'

const { fieldNames: FIELD_NAMES } = TRANSLATIONS_MESSAGES

type FieldName = keyof typeof FIELD_NAMES

function isFieldName(segment: string): segment is FieldName {
  return Object.hasOwn(FIELD_NAMES, segment)
}

/**
 * How the owner reads a field path (pure): `chapters.hero.title` is
 * "Capitolo · hero · Titolo" and `stats.0.label` is "Numero · 1 · Etichetta".
 * A word with no name here (a chapter key, a skill area) is shown as it is.
 */
export function toFieldLabel(field: string): string {
  const parts = field.split('.').map((segment) => {
    if (/^\d+$/.test(segment)) {
      return String(Number(segment) + 1)
    }
    return isFieldName(segment) ? FIELD_NAMES[segment] : segment
  })
  return TRANSLATIONS_MESSAGES.fieldPath(parts)
}
