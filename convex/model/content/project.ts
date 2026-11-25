import { type Infer, v } from 'convex/values'

/**
 * Project collection (GLOSSARY: Project): one document per project, keyed by
 * its slug. This is the part Home needs for its slabs and faces; the full
 * project (period, links, chapters, SEO) grows here with ticket 09.
 */

/** GLOSSARY "Project kind": lavoro · open source · cliente · personale · prototipo. */
export const projectKindValidator = v.union(
  v.literal('work'),
  v.literal('open-source'),
  v.literal('client'),
  v.literal('personal'),
  v.literal('prototype'),
)
export type ProjectKind = Infer<typeof projectKindValidator>

/** A reserved project shows the method only (ADR 0009). */
export const projectVisibilityValidator = v.union(
  v.literal('public'),
  v.literal('reserved'),
)

/**
 * The theme colour pair a project wears on its slab and on a face that
 * stands for it. It lives only here (PLAN, data model).
 */
export const projectColorTokenValidator = v.union(
  v.literal('surface'),
  v.literal('accent'),
  v.literal('blue'),
  v.literal('teal'),
  v.literal('orange'),
  v.literal('yellow'),
)
export type ProjectColorToken = Infer<typeof projectColorTokenValidator>

export const projectFieldsValidator = v.object({
  /** Position in the project order (Lavori, the Home gallery), lowest first. */
  order: v.number(),
  kind: projectKindValidator,
  visibility: projectVisibilityValidator,
  colorToken: projectColorTokenValidator,
})
export type ProjectFields = Infer<typeof projectFieldsValidator>

export const projectContentFieldsValidator = v.object({
  title: v.string(),
  /** The one line under the title on a slab. */
  line: v.string(),
})
export type ProjectContentFields = Infer<typeof projectContentFieldsValidator>

export const EMPTY_PROJECT_FIELDS: ProjectFields = {
  order: 0,
  kind: 'personal',
  visibility: 'public',
  colorToken: 'surface',
}

export const EMPTY_PROJECT_CONTENT_FIELDS: ProjectContentFields = {
  title: '',
  line: '',
}

/** The per-locale content of a record that carries more (a snapshot entry). */
export function pickProjectContentFields(
  record: ProjectContentFields,
): ProjectContentFields {
  return { title: record.title, line: record.line }
}
