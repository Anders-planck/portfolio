import {
  EMPTY_PROFILE_CONTENT_FIELDS,
  pickProfileContentFields,
  type ProfileContentFields,
} from './profile'
import type { Snapshot } from './snapshot'

/**
 * The Italian texts Home and Percorso always show. Left out on purpose: the
 * lead and the languages of Percorso (hidden when empty) and its two names
 * in the chapter index (they fall back on the eyebrow).
 */
const SHOWN_ITALIAN_FIELDS = [
  'statusLabel',
  'availabilityLabel',
  'titleLine1',
  'titleLine2',
  'subtitle',
  'contactLabel',
  'percorsoTitle',
] as const satisfies readonly (keyof ProfileContentFields)[]

const SKILL_AREAS = ['frontend', 'backend', 'infra'] as const

const isBlank = (text: string) => text.trim() === ''

const toFinding = (field: string, locale: 'it' | null) => ({
  rule: 'profile-text' as const,
  severity: 'block' as const,
  field,
  locale,
  message: 'The site shows this text: it cannot be empty in Italian',
})

/**
 * Every text of the Profile that Home, the footer or Percorso always show
 * must be written in Italian, the source language: an emptied Profile, once
 * published, left Home without its title and Percorso offline in every
 * locale. A translation may stay empty: the site falls back to Italian
 * field by field. The email and the links may be left out on purpose
 * (`hrefrule.ts` says so). Structural, so it always blocks (not in Regole).
 * Same finding shape as `rules.ts`, without importing it (see
 * `numeralrule.ts`).
 */
export function profileTextRule(snapshot: Snapshot) {
  if (snapshot.collection !== 'profile') {
    return []
  }
  const { fields } = snapshot
  const italianRecord = snapshot.content.find(({ locale }) => locale === 'it')
  const italian =
    italianRecord === undefined
      ? EMPTY_PROFILE_CONTENT_FIELDS
      : pickProfileContentFields(italianRecord)
  // The dot and the contact button show only with what they stand for.
  const shownFields = SHOWN_ITALIAN_FIELDS.filter(
    (field) =>
      (field !== 'availabilityLabel' || fields.isAvailable) &&
      (field !== 'contactLabel' || !isBlank(fields.email)),
  )
  return [
    ...(isBlank(fields.name) ? [toFinding('name', null)] : []),
    ...SKILL_AREAS.filter((area) => isBlank(fields.skills[area])).map((area) =>
      toFinding(`skills.${area}`, null),
    ),
    ...shownFields
      .filter((field) => isBlank(italian[field]))
      .map((field) => toFinding(field, 'it')),
    ...italian.stats.flatMap((stat, position) =>
      (['label', 'value'] as const)
        .filter((part) => isBlank(stat[part]))
        .map((part) => toFinding(`stats.${String(position)}.${part}`, 'it')),
    ),
  ]
}
