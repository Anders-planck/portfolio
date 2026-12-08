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
  storedNoteContentFieldsValidator,
} from '../notes/fields'
import {
  appearanceFieldsValidator,
  storedAppearanceFieldsValidator,
} from './appearancecollection'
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
export function toSnapshotShape<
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

export const profileShape = toSnapshotShape(
  'profile',
  profileFieldsValidator,
  storedProfileContentFieldsValidator.fields,
)
export const noteShape = toSnapshotShape(
  'note',
  noteFieldsValidator,
  noteContentFieldsValidator.fields,
)
export const storedNoteShape = toSnapshotShape(
  'note',
  noteFieldsValidator,
  storedNoteContentFieldsValidator.fields,
)
export const pageShape = toSnapshotShape(
  'page',
  pageFieldsValidator,
  pageContentFieldsValidator.fields,
)
export const sceneShape = toSnapshotShape(
  'scene',
  sceneFieldsValidator,
  sceneContentFieldsValidator.fields,
)
export const milestoneShape = toSnapshotShape(
  'milestone',
  storedMilestoneFieldsValidator,
  storedMilestoneContentFieldsValidator.fields,
)
// The appearance has no copy: its snapshot holds no locale content.
export const storedAppearanceShape = toSnapshotShape(
  'appearance',
  storedAppearanceFieldsValidator,
  {},
)
export const appearanceShape = toSnapshotShape(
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
