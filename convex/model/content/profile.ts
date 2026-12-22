import { type Infer, v } from 'convex/values'

/**
 * Profile collection: who the owner is. One document (key `main`) with shared
 * fields plus one content record per locale. Feeds Home, Percorso and the CV.
 * Numbers never live here: they are metrics (ADR 0004).
 */
export const profileFieldsValidator = v.object({
  name: v.string(),
  email: v.string(),
  links: v.array(v.object({ label: v.string(), href: v.string() })),
  isAvailable: v.boolean(),
  skills: v.object({
    frontend: v.string(),
    backend: v.string(),
    infra: v.string(),
  }),
  /**
   * The CV the header links to: a PDF in Media, or null. Optional because
   * drafts and versions written before it existed lack it; readers turn a
   * missing value into null.
   */
  cvMediaId: v.optional(v.union(v.id('media'), v.null())),
})

/** One figure of Percorso's header: a label and a value written as prose. */
export const profileStatValidator = v.object({
  label: v.string(),
  /** Prose: a figure is a metric reference `{{m:key}}` (ADR 0004). */
  value: v.string(),
})
export type ProfileStat = Infer<typeof profileStatValidator>

/** The header of Percorso shows at most this many stats. */
export const MAX_PROFILE_STATS = 6

export const profileContentFieldsValidator = v.object({
  statusLabel: v.string(),
  /** Accessible name of the availability dot next to the status label. */
  availabilityLabel: v.string(),
  titleLine1: v.string(),
  titleLine2: v.string(),
  subtitle: v.string(),
  /** Text of the email link. */
  contactLabel: v.string(),
  languages: v.string(),
  /** The heading and lead of Percorso's opening chapter. */
  percorsoTitle: v.string(),
  percorsoLead: v.string(),
  /** The opening and closing chapters in Percorso's chapter index. */
  percorsoOpeningIndexLabel: v.string(),
  percorsoClosingIndexLabel: v.string(),
  /** The stats under Percorso's lead, in order. */
  stats: v.array(profileStatValidator),
})

/**
 * A locale's content as stored (a draft row, a version): records written
 * before Percorso's header existed lack it, so the three fields are optional
 * there and `pickProfileContentFields` turns a missing one into its empty
 * value. Nothing else sees the optional shape.
 */
export const storedProfileContentFieldsValidator = v.object({
  ...profileContentFieldsValidator.fields,
  percorsoTitle: v.optional(v.string()),
  percorsoLead: v.optional(v.string()),
  percorsoOpeningIndexLabel: v.optional(v.string()),
  percorsoClosingIndexLabel: v.optional(v.string()),
  stats: v.optional(v.array(profileStatValidator)),
})
export type StoredProfileContentFields = Infer<
  typeof storedProfileContentFieldsValidator
>

export type ProfileFields = Infer<typeof profileFieldsValidator>
export type ProfileContentFields = Infer<typeof profileContentFieldsValidator>

/**
 * The per-locale content fields of a record that carries more (a table row,
 * a snapshot entry). The one place that lists them, so a new field is added
 * here and in the validator only.
 */
export function pickProfileContentFields(
  record: StoredProfileContentFields,
): ProfileContentFields {
  return {
    statusLabel: record.statusLabel,
    availabilityLabel: record.availabilityLabel,
    titleLine1: record.titleLine1,
    titleLine2: record.titleLine2,
    subtitle: record.subtitle,
    contactLabel: record.contactLabel,
    languages: record.languages,
    percorsoTitle: record.percorsoTitle ?? '',
    percorsoLead: record.percorsoLead ?? '',
    percorsoOpeningIndexLabel: record.percorsoOpeningIndexLabel ?? '',
    percorsoClosingIndexLabel: record.percorsoClosingIndexLabel ?? '',
    stats: record.stats ?? [],
  }
}

/** Values a document or locale record starts from before its first edit. */
export const EMPTY_PROFILE_FIELDS: ProfileFields = {
  name: '',
  email: '',
  links: [],
  isAvailable: false,
  skills: { frontend: '', backend: '', infra: '' },
  cvMediaId: null,
}

export const EMPTY_PROFILE_CONTENT_FIELDS: ProfileContentFields = {
  statusLabel: '',
  availabilityLabel: '',
  titleLine1: '',
  titleLine2: '',
  subtitle: '',
  contactLabel: '',
  languages: '',
  percorsoTitle: '',
  percorsoLead: '',
  percorsoOpeningIndexLabel: '',
  percorsoClosingIndexLabel: '',
  stats: [],
}
