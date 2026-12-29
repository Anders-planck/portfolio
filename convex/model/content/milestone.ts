import { type Infer, v } from 'convex/values'

import { isPeriodBackwards } from './projectperiodrule'

/**
 * Milestone collection (GLOSSARY: Milestone): one document per step of the
 * career path, keyed by a slug that is also its anchor on Percorso. Home's
 * timeline reads its title and dates; Percorso reads all of it.
 */

/** A month of a year, or the whole year when `month` is null (1–12). */
export const monthOfYearValidator = v.object({
  year: v.number(),
  month: v.union(v.number(), v.null()),
})
export type MonthOfYear = Infer<typeof monthOfYearValidator>

/** The Block face a step lands on: 1–4, the Block's four faces (GLOSSARY). */
export const faceNumberValidator = v.union(
  v.literal(1),
  v.literal(2),
  v.literal(3),
  v.literal(4),
)
export type FaceNumber = Infer<typeof faceNumberValidator>

/** Dedicated date fields: figures here are dates, not prose (ADR 0004). */
export const milestoneFieldsValidator = v.object({
  startedOn: monthOfYearValidator,
  /** Null while the step is still going on ("oggi"). */
  endedOn: v.union(monthOfYearValidator, v.null()),
  /** The face of the Block that stands for this step on Percorso. */
  faceNumber: faceNumberValidator,
})
export type MilestoneFields = Infer<typeof milestoneFieldsValidator>

/**
 * A step's shared fields as stored (a draft row, a version): records written
 * before the face existed lack it, so it is optional there and
 * `toMilestoneFields` turns a missing one into the first face.
 */
export const storedMilestoneFieldsValidator = v.object({
  ...milestoneFieldsValidator.fields,
  faceNumber: v.optional(faceNumberValidator),
})
export type StoredMilestoneFields = Infer<typeof storedMilestoneFieldsValidator>

/** The fields a reader works with: a missing face is the first one. */
export function toMilestoneFields(
  stored: StoredMilestoneFields,
): MilestoneFields {
  return {
    startedOn: stored.startedOn,
    endedOn: stored.endedOn,
    faceNumber: stored.faceNumber ?? 1,
  }
}

export const milestoneContentFieldsValidator = v.object({
  /** What the step was, e.g. "Software Engineer · Madisoft". */
  title: v.string(),
  /** The short name on the Block face, e.g. "Madisoft". */
  faceLabel: v.string(),
  /** The name in Percorso's chapter index; empty: the face's short name. */
  indexLabel: v.string(),
  /** The heading of the step on Percorso; empty: the title. */
  percorsoTitle: v.string(),
  /** One line under the title. */
  note: v.string(),
  bullets: v.array(v.string()),
  tags: v.array(v.string()),
})
export type MilestoneContentFields = Infer<
  typeof milestoneContentFieldsValidator
>

/** A step's copy as stored: only the title existed before ticket 10. */
export const storedMilestoneContentFieldsValidator = v.object({
  ...milestoneContentFieldsValidator.fields,
  faceLabel: v.optional(v.string()),
  indexLabel: v.optional(v.string()),
  percorsoTitle: v.optional(v.string()),
  note: v.optional(v.string()),
  bullets: v.optional(v.array(v.string())),
  tags: v.optional(v.array(v.string())),
})
export type StoredMilestoneContentFields = Infer<
  typeof storedMilestoneContentFieldsValidator
>

export const EMPTY_MILESTONE_FIELDS: MilestoneFields = {
  startedOn: { year: 2026, month: null },
  endedOn: null,
  faceNumber: 1,
}

export const EMPTY_MILESTONE_CONTENT_FIELDS: MilestoneContentFields = {
  title: '',
  faceLabel: '',
  indexLabel: '',
  percorsoTitle: '',
  note: '',
  bullets: [],
  tags: [],
}

/**
 * The per-locale content of a record that carries more (a snapshot entry).
 * The one place that lists the content fields besides the validator.
 */
export function pickMilestoneContentFields(
  record: StoredMilestoneContentFields,
): MilestoneContentFields {
  return {
    title: record.title,
    faceLabel: record.faceLabel ?? '',
    indexLabel: record.indexLabel ?? '',
    percorsoTitle: record.percorsoTitle ?? '',
    note: record.note ?? '',
    bullets: record.bullets ?? [],
    tags: record.tags ?? [],
  }
}

/** The most steps the career path holds: a page's chapters, less its two. */
export const MAX_MILESTONES = 10

/** What one step may hold, checked on save; the CMS inputs use the same. */
export const MILESTONE_LIMITS = {
  /** The years ADR 0004 lets dates use. */
  year: { min: 1990, max: 2099 },
  bullets: 6,
  tags: 8,
  noteLength: 200,
  itemLength: 160,
} as const

const MONTHS_PER_YEAR = 12

function isMonthOfYearInLimits({ year, month }: MonthOfYear) {
  return (
    Number.isInteger(year) &&
    year >= MILESTONE_LIMITS.year.min &&
    year <= MILESTONE_LIMITS.year.max &&
    (month === null ||
      (Number.isInteger(month) && month >= 1 && month <= MONTHS_PER_YEAR))
  )
}

/** A month counts from its year's January when the step names only a year. */
export function toMonthIndex({ year, month }: MonthOfYear) {
  return year * MONTHS_PER_YEAR + (month ?? 1)
}

/** Whether the dates an edit names are real and in order (pure). */
export function areMilestoneFieldsInLimits(
  fields: Partial<MilestoneFields>,
): boolean {
  const { startedOn, endedOn } = fields
  return (
    (startedOn === undefined || isMonthOfYearInLimits(startedOn)) &&
    (endedOn === undefined ||
      endedOn === null ||
      isMonthOfYearInLimits(endedOn)) &&
    (startedOn === undefined ||
      endedOn === undefined ||
      endedOn === null ||
      !isPeriodBackwards(startedOn, endedOn))
  )
}

/** Whether the lists and lengths an edit names fit the page (pure). */
export function areMilestoneContentInLimits(
  content: Partial<MilestoneContentFields>,
): boolean {
  const { note, bullets, tags } = content
  const items = [...(bullets ?? []), ...(tags ?? [])]
  return (
    (bullets === undefined || bullets.length <= MILESTONE_LIMITS.bullets) &&
    (tags === undefined || tags.length <= MILESTONE_LIMITS.tags) &&
    (note === undefined || note.length <= MILESTONE_LIMITS.noteLength) &&
    items.every((item) => item.length <= MILESTONE_LIMITS.itemLength)
  )
}

const MILESTONE_KEY_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/

/** The anchors of Percorso's opening and closing chapters. */
export const PERCORSO_FIXED_CHAPTER_KEYS = ['percorso', 'competenze'] as const

/**
 * A step's key is its anchor on Percorso: kebab case, as a chapter key, and
 * never the anchor of the opening or closing chapter.
 */
export function isMilestoneKey(key: string): boolean {
  return (
    MILESTONE_KEY_PATTERN.test(key) &&
    !(PERCORSO_FIXED_CHAPTER_KEYS as readonly string[]).includes(key)
  )
}
