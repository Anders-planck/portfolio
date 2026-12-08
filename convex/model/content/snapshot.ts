import {
  type GenericValidator,
  type Infer,
  type PropertyValidators,
  v,
} from 'convex/values'

import {
  noteContentFieldsValidator,
  noteFieldsValidator,
  pickNoteContentFields,
} from '../notes/fields'
import { appearanceFieldsValidator } from './appearancecollection'
import { type Locale, localeValidator } from './locales'
import {
  milestoneContentFieldsValidator,
  milestoneFieldsValidator,
  pickMilestoneContentFields,
  storedMilestoneContentFieldsValidator,
  storedMilestoneFieldsValidator,
  toMilestoneFields,
} from './milestone'
import {
  pageContentFieldsValidator,
  pageFieldsValidator,
  pickPageContentFields,
} from './page'
import {
  pickProfileContentFields,
  profileContentFieldsValidator,
  profileFieldsValidator,
  storedProfileContentFieldsValidator,
} from './profile'
import {
  pickProjectContentFields,
  projectContentFieldsValidator,
  projectFieldsValidator,
  storedProjectContentFieldsValidator,
  storedProjectFieldsValidator,
  toProjectContentRecord,
  toProjectFields,
} from './project'
import {
  pickSceneContentFields,
  sceneContentFieldsValidator,
  sceneFieldsValidator,
} from './scene'
import {
  pickSiteSettingsContentFields,
  siteSettingsContentFieldsValidator,
  siteSettingsFieldsValidator,
} from './sitesettings'

/** Collections the store knows. Each one adds a literal and a snapshot shape. */
export const collectionValidator = v.union(
  v.literal('profile'),
  v.literal('note'),
  v.literal('page'),
  v.literal('scene'),
  v.literal('project'),
  v.literal('milestone'),
  v.literal('appearance'),
  v.literal('siteSettings'),
)
export type Collection = Infer<typeof collectionValidator>

// Read from the validator, so a new collection literal is enough.
const COLLECTIONS: readonly Collection[] = collectionValidator.members.map(
  (member) => member.value,
)

export function isCollection(value: unknown): value is Collection {
  return COLLECTIONS.some((collection) => collection === value)
}

export const documentRefValidator = v.object({
  collection: collectionValidator,
  key: v.string(),
})
export type DocumentRef = Infer<typeof documentRefValidator>

/** One string per document, e.g. `profile/main`, for comparing and messages. */
export function toDocumentPath({ collection, key }: DocumentRef) {
  return `${collection}/${key}`
}

/** A document picked for publish, with the draft revision the owner reviewed. */
export const reviewedDraftValidator = documentRefValidator.extend({
  revision: v.number(),
})
export type ReviewedDraft = Infer<typeof reviewedDraftValidator>

/**
 * A collection's snapshot: its literal, its shared fields and one content
 * record per locale. Built per collection so the union stays discriminated.
 */
function toSnapshotShape<
  TCollection extends Collection,
  Fields extends GenericValidator,
  Content extends PropertyValidators,
>(collection: TCollection, fields: Fields, content: Content) {
  return v.object({
    collection: v.literal(collection),
    key: v.string(),
    fields,
    content: v.array(v.object({ ...content, locale: localeValidator })),
  })
}

/** A collection's document as one locale sees it (null: no content there). */
function toLocalizedShape<
  TCollection extends Collection,
  Fields extends GenericValidator,
  Content extends GenericValidator,
>(collection: TCollection, fields: Fields, content: Content) {
  return v.object({
    collection: v.literal(collection),
    key: v.string(),
    locale: localeValidator,
    fields,
    content: v.union(content, v.null()),
  })
}

const profileShape = toSnapshotShape(
  'profile',
  profileFieldsValidator,
  storedProfileContentFieldsValidator.fields,
)
const noteShape = toSnapshotShape(
  'note',
  noteFieldsValidator,
  noteContentFieldsValidator.fields,
)
const pageShape = toSnapshotShape(
  'page',
  pageFieldsValidator,
  pageContentFieldsValidator.fields,
)
const sceneShape = toSnapshotShape(
  'scene',
  sceneFieldsValidator,
  sceneContentFieldsValidator.fields,
)
const milestoneShape = toSnapshotShape(
  'milestone',
  storedMilestoneFieldsValidator,
  storedMilestoneContentFieldsValidator.fields,
)
// The appearance has no copy: its snapshot holds no locale content.
const appearanceShape = toSnapshotShape(
  'appearance',
  appearanceFieldsValidator,
  {},
)
const siteSettingsShape = toSnapshotShape(
  'siteSettings',
  siteSettingsFieldsValidator,
  siteSettingsContentFieldsValidator.fields,
)

/**
 * A whole document at one point in time: shared fields plus every locale.
 * Versions store it, rules read it, preview and the public site render it.
 */
export const snapshotValidator = v.union(
  profileShape,
  noteShape,
  pageShape,
  sceneShape,
  toSnapshotShape(
    'project',
    projectFieldsValidator,
    projectContentFieldsValidator.fields,
  ),
  milestoneShape,
  appearanceShape,
  siteSettingsShape,
)
export type Snapshot = Infer<typeof snapshotValidator>

/**
 * What a version row may hold: the same, except that a project saved before
 * ticket 09 lacks the fields it added. `toSnapshotFromStored` fills them in on
 * every read, so nothing outside the store sees the old shape.
 */
export const storedSnapshotValidator = v.union(
  profileShape,
  noteShape,
  pageShape,
  sceneShape,
  toSnapshotShape(
    'project',
    storedProjectFieldsValidator,
    storedProjectContentFieldsValidator.fields,
  ),
  milestoneShape,
  appearanceShape,
  siteSettingsShape,
)
export type StoredSnapshot = Infer<typeof storedSnapshotValidator>

export function toSnapshotFromStored(stored: StoredSnapshot): Snapshot {
  if (stored.collection !== 'project') {
    return stored
  }
  return {
    ...stored,
    fields: toProjectFields(stored.fields),
    content: stored.content.map((record) => toProjectContentRecord(record)),
  }
}

export type SnapshotOf<TCollection extends Collection> = Extract<
  Snapshot,
  { collection: TCollection }
>

/** One document as one locale sees it; `content` is null if that locale has none. */
export const localizedDocumentValidator = v.union(
  toLocalizedShape(
    'profile',
    profileFieldsValidator,
    profileContentFieldsValidator,
  ),
  toLocalizedShape('note', noteFieldsValidator, noteContentFieldsValidator),
  toLocalizedShape('page', pageFieldsValidator, pageContentFieldsValidator),
  toLocalizedShape('scene', sceneFieldsValidator, sceneContentFieldsValidator),
  toLocalizedShape(
    'project',
    projectFieldsValidator,
    projectContentFieldsValidator,
  ),
  toLocalizedShape(
    'milestone',
    milestoneFieldsValidator,
    milestoneContentFieldsValidator,
  ),
  toLocalizedShape('appearance', appearanceFieldsValidator, v.object({})),
  toLocalizedShape(
    'siteSettings',
    siteSettingsFieldsValidator,
    siteSettingsContentFieldsValidator,
  ),
)
export type LocalizedDocument = Infer<typeof localizedDocumentValidator>

/** The content record of `locale`, or undefined if that locale has none. */
export function findLocaleRecord<LocaleRecord extends { locale: Locale }>(
  records: readonly LocaleRecord[],
  locale: Locale,
): LocaleRecord | undefined {
  return records.find((record) => record.locale === locale)
}

function pickInLocale<LocaleRecord extends { locale: Locale }, Content>(
  records: readonly LocaleRecord[],
  locale: Locale,
  pick: (record: LocaleRecord) => Content,
): Content | null {
  const record = findLocaleRecord(records, locale)
  return record === undefined ? null : pick(record)
}

export function toLocalizedDocumentFromSnapshot(
  snapshot: Snapshot,
  locale: Locale,
): LocalizedDocument {
  // One case per collection, so each content keeps its own type.
  switch (snapshot.collection) {
    case 'profile':
      return {
        ...snapshot,
        locale,
        content: pickInLocale(
          snapshot.content,
          locale,
          pickProfileContentFields,
        ),
      }
    case 'note':
      return {
        ...snapshot,
        locale,
        content: pickInLocale(snapshot.content, locale, pickNoteContentFields),
      }
    case 'page':
      return {
        ...snapshot,
        locale,
        content: pickInLocale(snapshot.content, locale, pickPageContentFields),
      }
    case 'scene':
      return {
        ...snapshot,
        locale,
        content: pickInLocale(snapshot.content, locale, pickSceneContentFields),
      }
    case 'project':
      return {
        ...snapshot,
        locale,
        content: pickInLocale(
          snapshot.content,
          locale,
          pickProjectContentFields,
        ),
      }
    case 'milestone':
      return {
        ...snapshot,
        fields: toMilestoneFields(snapshot.fields),
        locale,
        content: pickInLocale(
          snapshot.content,
          locale,
          pickMilestoneContentFields,
        ),
      }
    case 'appearance':
      return { ...snapshot, locale, content: null }
    case 'siteSettings':
      return {
        ...snapshot,
        locale,
        content: pickInLocale(
          snapshot.content,
          locale,
          pickSiteSettingsContentFields,
        ),
      }
  }
}
