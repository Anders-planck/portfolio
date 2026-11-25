import { type Infer, v } from 'convex/values'

/**
 * Milestone collection (GLOSSARY: Milestone): one document per step of the
 * career path, keyed by a slug. This is the part the Home timeline needs;
 * year, note, bullets, tags and the face mapping grow here with ticket 10.
 */

/** A month of a year, or the whole year when `month` is null (1–12). */
export const monthOfYearValidator = v.object({
  year: v.number(),
  month: v.union(v.number(), v.null()),
})
export type MonthOfYear = Infer<typeof monthOfYearValidator>

/** Dedicated date fields: figures here are dates, not prose (ADR 0004). */
export const milestoneFieldsValidator = v.object({
  startedOn: monthOfYearValidator,
  /** Null while the step is still going on ("oggi"). */
  endedOn: v.union(monthOfYearValidator, v.null()),
})
export type MilestoneFields = Infer<typeof milestoneFieldsValidator>

export const milestoneContentFieldsValidator = v.object({
  /** What the step was, e.g. "Software Engineer · Madisoft". */
  title: v.string(),
})
export type MilestoneContentFields = Infer<
  typeof milestoneContentFieldsValidator
>

export const EMPTY_MILESTONE_FIELDS: MilestoneFields = {
  startedOn: { year: 2026, month: null },
  endedOn: null,
}

export const EMPTY_MILESTONE_CONTENT_FIELDS: MilestoneContentFields = {
  title: '',
}

/** The per-locale content of a record that carries more (a snapshot entry). */
export function pickMilestoneContentFields(
  record: MilestoneContentFields,
): MilestoneContentFields {
  return { title: record.title }
}
