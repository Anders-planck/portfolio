import { type Infer, v } from 'convex/values'

import { monthOfYearValidator } from './milestone'

/**
 * Project collection (GLOSSARY: Project): one document per project, keyed by
 * its slug (the address `/lavori/<key>`). Shared fields plus one content
 * record per locale kept in the draft row (`projectdraft.ts`). Every
 * ProgettoView field lives here (PLAN, resolution 16); the colour lives only
 * in `colorToken` (PLAN, data model).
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

/** GLOSSARY "Project stage": in produzione · in sviluppo · specifica e design. */
export const projectStageValidator = v.union(
  v.literal('production'),
  v.literal('development'),
  v.literal('design'),
)
export type ProjectStage = Infer<typeof projectStageValidator>

/** A reserved project shows the method only (ADR 0009). */
export const projectVisibilityValidator = v.union(
  v.literal('public'),
  v.literal('reserved'),
)
export type ProjectVisibility = Infer<typeof projectVisibilityValidator>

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
  v.literal('purple'),
  v.literal('gray'),
)
export type ProjectColorToken = Infer<typeof projectColorTokenValidator>

/** A second colour of a project page; '' follows the slab's. */
export const projectTintValidator = v.union(
  projectColorTokenValidator,
  v.literal('neutral'),
  v.literal(''),
)
export type ProjectTint = Infer<typeof projectTintValidator>

/** Where to verify the project; an empty address means "none". */
export const projectLinksValidator = v.object({
  repo: v.string(),
  npm: v.string(),
  live: v.string(),
})
export type ProjectLinks = Infer<typeof projectLinksValidator>

/**
 * The two metrics of the share of work made with an agent (commits or PRs):
 * the percentage and the bar are computed from them (ADR 0004). '' means none.
 */
export const projectAiShareValidator = v.object({
  countMetricKey: v.string(),
  totalMetricKey: v.string(),
})
export type ProjectAiShare = Infer<typeof projectAiShareValidator>

export const projectFieldsValidator = v.object({
  /** Position in the project order (Lavori, the Home gallery, "prossimo"), lowest first. */
  order: v.number(),
  kind: projectKindValidator,
  stage: projectStageValidator,
  visibility: projectVisibilityValidator,
  colorToken: projectColorTokenValidator,
  /** The kind tag on the project page. */
  tagColorToken: projectTintValidator,
  /** The last box of the project's architecture. */
  lastStepColorToken: projectTintValidator,
  /** A hidden project stays out of the site once published (gallery, order, address). */
  isHidden: v.boolean(),
  /** Dedicated period fields: dates, not prose (ADR 0004). */
  startedOn: monthOfYearValidator,
  /** Null while the project goes on. */
  endedOn: v.union(monthOfYearValidator, v.null()),
  /** The organisation it was made for or with, e.g. the employer; '' for none. */
  organization: v.string(),
  links: projectLinksValidator,
  aiShare: projectAiShareValidator,
})
export type ProjectFields = Infer<typeof projectFieldsValidator>

/** One number "In breve": a label and a value (text or a metric reference). */
export const projectStatValidator = v.object({
  label: v.string(),
  value: v.string(),
})
export type ProjectStat = Infer<typeof projectStatValidator>

/** One layer of the architecture, from the entry point down. */
export const projectArchitectureStepValidator = v.object({
  title: v.string(),
  detail: v.string(),
  /** The step the project is proudest of: drawn with the accent. */
  isEmphasis: v.boolean(),
})
export type ProjectArchitectureStep = Infer<
  typeof projectArchitectureStepValidator
>

export const projectContentFieldsValidator = v.object({
  title: v.string(),
  /** The one line under the title on a slab. */
  line: v.string(),
  /** The proof on a slab in Lavori (prose: figures are metric references). */
  proof: v.string(),
  subtitle: v.string(),
  /** When it was made, in words; empty: from the period. */
  whenText: v.string(),
  /** Where the figures come from; empty: only when they were checked. */
  sourceText: v.string(),
  stats: v.array(projectStatValidator),
  problemTitle: v.string(),
  problem: v.string(),
  architecture: v.array(projectArchitectureStepValidator),
  architectureNote: v.string(),
  /** How AI works in the product (publish rule: filled in every locale). */
  aiProduct: v.string(),
  /** How AI was used to build it. */
  aiDev: v.string(),
  /** What the share counts: "dei commit co-firmati con Claude". */
  aiShareLabel: v.string(),
  limits: v.array(v.string()),
  learned: v.string(),
  seoTitle: v.string(),
  seoDescription: v.string(),
  /** The address of the project in this language (resolution 19), the last
   * part of `/en/lavori/<slug>`; '' keeps the project's key. The only place
   * a per-language slug is stored. */
  seoSlug: v.string(),
})
export type ProjectContentFields = Infer<typeof projectContentFieldsValidator>

/**
 * What the database may hold of a project's shared fields: the four ticket 08
 * stored are required and everything ticket 09 added is optional, so a
 * deployment that holds projects saved before it still validates. Reads turn
 * it into `ProjectFields` with `toProjectFields`.
 */
export const storedProjectFieldsValidator = v.object({
  ...projectFieldsValidator.partial().fields,
  order: v.number(),
  kind: projectKindValidator,
  visibility: projectVisibilityValidator,
  colorToken: projectColorTokenValidator,
})
export type StoredProjectFields = Infer<typeof storedProjectFieldsValidator>

/** The same for one locale's copy: only `title` and `line` are required. */
export const storedProjectContentFieldsValidator = v.object({
  ...projectContentFieldsValidator.partial().fields,
  title: v.string(),
  line: v.string(),
})
export type StoredProjectContentFields = Infer<
  typeof storedProjectContentFieldsValidator
>

export const EMPTY_PROJECT_FIELDS: ProjectFields = {
  order: 0,
  kind: 'personal',
  stage: 'development',
  visibility: 'public',
  colorToken: 'surface',
  tagColorToken: '',
  lastStepColorToken: '',
  isHidden: false,
  startedOn: { year: 2026, month: null },
  endedOn: null,
  organization: '',
  links: { repo: '', npm: '', live: '' },
  aiShare: { countMetricKey: '', totalMetricKey: '' },
}

export const EMPTY_PROJECT_CONTENT_FIELDS: ProjectContentFields = {
  title: '',
  line: '',
  proof: '',
  subtitle: '',
  whenText: '',
  sourceText: '',
  stats: [],
  problemTitle: '',
  problem: '',
  architecture: [],
  architectureNote: '',
  aiProduct: '',
  aiDev: '',
  aiShareLabel: '',
  limits: [],
  learned: '',
  seoTitle: '',
  seoDescription: '',
  seoSlug: '',
}

/** The per-locale content of a record that carries more (a snapshot entry). */
export function pickProjectContentFields(
  record: ProjectContentFields,
): ProjectContentFields {
  return {
    title: record.title,
    line: record.line,
    proof: record.proof,
    subtitle: record.subtitle,
    whenText: record.whenText,
    sourceText: record.sourceText,
    stats: record.stats,
    problemTitle: record.problemTitle,
    problem: record.problem,
    architecture: record.architecture,
    architectureNote: record.architectureNote,
    aiProduct: record.aiProduct,
    aiDev: record.aiDev,
    aiShareLabel: record.aiShareLabel,
    limits: record.limits,
    learned: record.learned,
    seoTitle: record.seoTitle,
    seoDescription: record.seoDescription,
    seoSlug: record.seoSlug,
  }
}

/** The most items one list of a project holds (stats, architecture, limits). */
export const MAX_PROJECT_LIST_ITEMS = 8

/** A project's address is its key: lowercase words joined by hyphens. */
export const PROJECT_KEY_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const MAX_PROJECT_KEY_LENGTH = 48

export function isProjectKey(value: string): boolean {
  return (
    value.length >= 2 &&
    value.length <= MAX_PROJECT_KEY_LENGTH &&
    PROJECT_KEY_PATTERN.test(value)
  )
}

/** A stored project's shared fields with the defaults of what it lacks. */
export function toProjectFields(stored: StoredProjectFields): ProjectFields {
  const defaults = EMPTY_PROJECT_FIELDS
  return {
    order: stored.order,
    kind: stored.kind,
    stage: stored.stage ?? defaults.stage,
    visibility: stored.visibility,
    colorToken: stored.colorToken,
    tagColorToken: stored.tagColorToken ?? defaults.tagColorToken,
    lastStepColorToken:
      stored.lastStepColorToken ?? defaults.lastStepColorToken,
    isHidden: stored.isHidden ?? defaults.isHidden,
    startedOn: stored.startedOn ?? defaults.startedOn,
    endedOn: stored.endedOn === undefined ? defaults.endedOn : stored.endedOn,
    organization: stored.organization ?? defaults.organization,
    links: stored.links ?? defaults.links,
    aiShare: stored.aiShare ?? defaults.aiShare,
  }
}

/** A stored locale record with the defaults of the fields it lacks. */
export function toProjectContentRecord<
  Stored extends StoredProjectContentFields,
>(stored: Stored): Stored & ProjectContentFields {
  return { ...EMPTY_PROJECT_CONTENT_FIELDS, ...stored }
}
