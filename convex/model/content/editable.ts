import { type GenericValidator, type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import {
  appearanceFieldsValidator,
  EMPTY_APPEARANCE_FIELDS,
} from './appearancecollection'
import { findDraftHead, readDraftSnapshot } from './drafts'
import type { Locale } from './locales'
import {
  EMPTY_MILESTONE_CONTENT_FIELDS,
  EMPTY_MILESTONE_FIELDS,
  milestoneContentFieldsValidator,
  milestoneFieldsValidator,
} from './milestone'
import {
  EMPTY_PAGE_CONTENT_FIELDS,
  EMPTY_PAGE_FIELDS,
  pageContentFieldsValidator,
  pageFieldsValidator,
} from './page'
import {
  EMPTY_PROFILE_CONTENT_FIELDS,
  EMPTY_PROFILE_FIELDS,
  profileContentFieldsValidator,
  profileFieldsValidator,
} from './profile'
import {
  EMPTY_PROJECT_CONTENT_FIELDS,
  EMPTY_PROJECT_FIELDS,
  projectContentFieldsValidator,
  projectFieldsValidator,
} from './project'
import {
  EMPTY_SCENE_CONTENT_FIELDS,
  EMPTY_SCENE_FIELDS,
  sceneContentFieldsValidator,
  sceneFieldsValidator,
} from './scene'
import {
  EMPTY_SITE_SETTINGS_CONTENT_FIELDS,
  EMPTY_SITE_SETTINGS_FIELDS,
  siteSettingsContentFieldsValidator,
  siteSettingsFieldsValidator,
} from './sitesettings'
import {
  type Collection,
  type LocalizedDocument,
  toLocalizedDocumentFromSnapshot,
} from './snapshot'

/**
 * What a CMS editor opens: one document's draft in one locale, with the
 * revision publish checks against. Every collection, one read.
 */

/**
 * The collections whose editors open through `content.getEditableDraft`.
 * Notes have their own editor read (`notes.getEditableNote`).
 */
export const editableCollectionValidator = v.union(
  v.literal('profile'),
  v.literal('page'),
  v.literal('scene'),
  v.literal('project'),
  v.literal('milestone'),
  v.literal('appearance'),
  v.literal('siteSettings'),
)
type EditableCollection = Infer<typeof editableCollectionValidator>

/** The values each collection's editor opens on before the first save. */
const EMPTY_DRAFT_VALUES = {
  profile: {
    fields: EMPTY_PROFILE_FIELDS,
    content: EMPTY_PROFILE_CONTENT_FIELDS,
  },
  page: { fields: EMPTY_PAGE_FIELDS, content: EMPTY_PAGE_CONTENT_FIELDS },
  scene: { fields: EMPTY_SCENE_FIELDS, content: EMPTY_SCENE_CONTENT_FIELDS },
  project: {
    fields: EMPTY_PROJECT_FIELDS,
    content: EMPTY_PROJECT_CONTENT_FIELDS,
  },
  milestone: {
    fields: EMPTY_MILESTONE_FIELDS,
    content: EMPTY_MILESTONE_CONTENT_FIELDS,
  },
  appearance: { fields: EMPTY_APPEARANCE_FIELDS, content: {} },
  siteSettings: {
    fields: EMPTY_SITE_SETTINGS_FIELDS,
    content: EMPTY_SITE_SETTINGS_CONTENT_FIELDS,
  },
} as const

/** A collection's editable draft. Built per collection so the union stays discriminated. */
function toEditableShape<
  TCollection extends Collection,
  Fields extends GenericValidator,
  Content extends GenericValidator,
>(collection: TCollection, fields: Fields, content: Content) {
  return v.object({
    collection: v.literal(collection),
    revision: v.union(v.number(), v.null()),
    savedAt: v.union(v.number(), v.null()),
    fields,
    content,
  })
}

/**
 * What the CMS editor opens: the draft in one locale, starting from empty
 * values where nothing is saved yet. `revision` and `savedAt` are null
 * before the document's first save (there is nothing to publish).
 */
export const editableDraftValidator = v.union(
  toEditableShape(
    'profile',
    profileFieldsValidator,
    profileContentFieldsValidator,
  ),
  toEditableShape('page', pageFieldsValidator, pageContentFieldsValidator),
  toEditableShape('scene', sceneFieldsValidator, sceneContentFieldsValidator),
  toEditableShape(
    'project',
    projectFieldsValidator,
    projectContentFieldsValidator,
  ),
  toEditableShape(
    'milestone',
    milestoneFieldsValidator,
    milestoneContentFieldsValidator,
  ),
  toEditableShape('appearance', appearanceFieldsValidator, v.object({})),
  toEditableShape(
    'siteSettings',
    siteSettingsFieldsValidator,
    siteSettingsContentFieldsValidator,
  ),
)
export type EditableDraft = Infer<typeof editableDraftValidator>

export async function readEditableDraft(
  ctx: QueryCtx,
  target: { collection: EditableCollection; key: string; locale: Locale },
): Promise<EditableDraft> {
  const head = await findDraftHead(ctx, target)
  const snapshot = await readDraftSnapshot(ctx, target)
  if (head === null || snapshot === null) {
    return toEmptyEditableDraft(target.collection)
  }
  const document = toLocalizedDocumentFromSnapshot(snapshot, target.locale)
  if (document.collection === 'note') {
    // Unreachable: the target names an editable collection.
    throw new Error('Notes open through notes.getEditableNote')
  }
  // One case per collection, so each content keeps its own type.
  switch (document.collection) {
    case 'profile':
      return toEditableFromDocument(document, head, EMPTY_DRAFT_VALUES.profile)
    case 'page':
      return toEditableFromDocument(document, head, EMPTY_DRAFT_VALUES.page)
    case 'scene':
      return toEditableFromDocument(document, head, EMPTY_DRAFT_VALUES.scene)
    case 'project':
      return toEditableFromDocument(document, head, EMPTY_DRAFT_VALUES.project)
    case 'milestone':
      return toEditableFromDocument(
        document,
        head,
        EMPTY_DRAFT_VALUES.milestone,
      )
    case 'appearance':
      return {
        collection: 'appearance',
        revision: head.revision,
        savedAt: head.updatedAt,
        fields: document.fields,
        content: {},
      }
    case 'siteSettings':
      return toEditableFromDocument(
        document,
        head,
        EMPTY_DRAFT_VALUES.siteSettings,
      )
  }
}

/** A saved draft in one locale; a locale with no copy yet opens empty. */
function toEditableFromDocument<Document extends LocalizedDocument>(
  document: Document,
  { revision, updatedAt }: { revision: number; updatedAt: number },
  empty: { content: NonNullable<Document['content']> },
): {
  collection: Document['collection']
  revision: number
  savedAt: number
  fields: Document['fields']
  content: NonNullable<Document['content']>
} {
  return {
    collection: document.collection,
    revision,
    savedAt: updatedAt,
    fields: document.fields,
    content: document.content ?? empty.content,
  }
}

function toEmptyEditableDraft(collection: EditableCollection): EditableDraft {
  const unsaved = { revision: null, savedAt: null }
  switch (collection) {
    case 'profile':
      return { collection, ...unsaved, ...EMPTY_DRAFT_VALUES.profile }
    case 'page':
      return { collection, ...unsaved, ...EMPTY_DRAFT_VALUES.page }
    case 'scene':
      return { collection, ...unsaved, ...EMPTY_DRAFT_VALUES.scene }
    case 'project':
      return { collection, ...unsaved, ...EMPTY_DRAFT_VALUES.project }
    case 'milestone':
      return { collection, ...unsaved, ...EMPTY_DRAFT_VALUES.milestone }
    case 'appearance':
      return { collection, ...unsaved, ...EMPTY_DRAFT_VALUES.appearance }
    case 'siteSettings':
      return { collection, ...unsaved, ...EMPTY_DRAFT_VALUES.siteSettings }
  }
}
