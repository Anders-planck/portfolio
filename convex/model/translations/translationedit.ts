import type { Locale } from '../content/locales'
import {
  EMPTY_MILESTONE_CONTENT_FIELDS,
  type MilestoneContentFields,
  pickMilestoneContentFields,
} from '../content/milestone'
import {
  EMPTY_PAGE_CONTENT_FIELDS,
  type PageContentFields,
  pickPageContentFields,
} from '../content/page'
import {
  EMPTY_PROFILE_CONTENT_FIELDS,
  pickProfileContentFields,
  type ProfileContentFields,
} from '../content/profile'
import {
  EMPTY_PROJECT_CONTENT_FIELDS,
  pickProjectContentFields,
  type ProjectContentFields,
} from '../content/project'
import {
  EMPTY_SCENE_CONTENT_FIELDS,
  pickSceneContentFields,
  type SceneContentFields,
} from '../content/scene'
import {
  EMPTY_SITE_SETTINGS_CONTENT_FIELDS,
  pickSiteSettingsContentFields,
  type SiteSettingsContentFields,
} from '../content/sitesettings'
import type { Snapshot } from '../content/snapshot'
import {
  EMPTY_NOTE_CONTENT_FIELDS,
  type NoteContentFields,
  pickNoteContentFields,
} from '../notes/fields'
import { SOURCE_LOCALE } from './fields'
import { withTextAtPath } from './textpath'

/**
 * A change to one text of one locale, in the shape the document's own draft
 * save takes: only the top-level field the text sits in (a page or a scene
 * sends its whole list, so every other chapter or face stays as it is).
 */
export type TranslationEdit =
  | { collection: 'profile'; content: Partial<ProfileContentFields> }
  | { collection: 'note'; content: Partial<NoteContentFields> }
  | { collection: 'page'; content: Partial<PageContentFields> }
  | { collection: 'scene'; content: Partial<SceneContentFields> }
  | { collection: 'project'; content: Partial<ProjectContentFields> }
  | { collection: 'milestone'; content: Partial<MilestoneContentFields> }
  | { collection: 'siteSettings'; content: Partial<SiteSettingsContentFields> }

/** One text to put at a field path. */
interface Change {
  path: readonly string[]
  text: string
}

/** `content` reduced to the one field `name`, the rest left out. */
function toPartialOf<Content extends object>(
  content: Content,
  name: string,
): Partial<Content> {
  return Object.fromEntries(
    Object.entries(content).filter(([entry]) => entry === name),
  ) as Partial<Content>
}

function toContentEdit<
  Stored extends { locale: Locale },
  Content extends object,
>(
  records: readonly Stored[],
  locale: Locale,
  shape: { pick: (record: Stored) => Content; empty: Content },
  change: { path: readonly string[]; text: string },
): Partial<Content> | null {
  const source = records.find((record) => record.locale === SOURCE_LOCALE)
  const [name] = change.path
  if (source === undefined || name === undefined) {
    return null
  }
  const current = records.find((record) => record.locale === locale)
  const written = withTextAtPath(
    current === undefined ? shape.empty : shape.pick(current),
    shape.pick(source),
    change.path,
    change.text,
  )
  return written === null ? null : toPartialOf(written, name)
}

/**
 * The edit that puts `text` in `field` of `locale` (pure), or null when the
 * Italian has no such field. Only that field changes: the other fields of
 * the locale are never sent, so none of them can be stored as empty.
 */
export function toTranslationEdit(
  snapshot: Snapshot,
  locale: Locale,
  field: string,
  text: string,
): TranslationEdit | null {
  const change: Change = { path: field.split('.'), text }
  switch (snapshot.collection) {
    case 'profile': {
      const content = toContentEdit(
        snapshot.content,
        locale,
        { pick: pickProfileContentFields, empty: EMPTY_PROFILE_CONTENT_FIELDS },
        change,
      )
      return content && { collection: 'profile', content }
    }
    case 'note': {
      const content = toContentEdit(
        snapshot.content,
        locale,
        { pick: pickNoteContentFields, empty: EMPTY_NOTE_CONTENT_FIELDS },
        change,
      )
      return content && { collection: 'note', content }
    }
    case 'page': {
      const content = toContentEdit(
        snapshot.content,
        locale,
        { pick: pickPageContentFields, empty: EMPTY_PAGE_CONTENT_FIELDS },
        change,
      )
      return content && { collection: 'page', content }
    }
    default:
      return toLayoutEdit(snapshot, locale, change)
  }
}

/** The scene, project and milestone share this half of `toTranslationEdit`. */
function toLayoutEdit(
  snapshot: Exclude<Snapshot, { collection: 'profile' | 'note' | 'page' }>,
  locale: Locale,
  change: Change,
): TranslationEdit | null {
  switch (snapshot.collection) {
    case 'scene': {
      const content = toContentEdit(
        snapshot.content,
        locale,
        { pick: pickSceneContentFields, empty: EMPTY_SCENE_CONTENT_FIELDS },
        change,
      )
      return content && { collection: 'scene', content }
    }
    case 'project': {
      const content = toContentEdit(
        snapshot.content,
        locale,
        { pick: pickProjectContentFields, empty: EMPTY_PROJECT_CONTENT_FIELDS },
        change,
      )
      return content && { collection: 'project', content }
    }
    case 'milestone': {
      const content = toContentEdit(
        snapshot.content,
        locale,
        {
          pick: pickMilestoneContentFields,
          empty: EMPTY_MILESTONE_CONTENT_FIELDS,
        },
        change,
      )
      return content && { collection: 'milestone', content }
    }
    case 'siteSettings': {
      const content = toContentEdit(
        snapshot.content,
        locale,
        {
          pick: pickSiteSettingsContentFields,
          empty: EMPTY_SITE_SETTINGS_CONTENT_FIELDS,
        },
        change,
      )
      return content && { collection: 'siteSettings', content }
    }
    // The appearance has no copy to translate.
    case 'appearance':
      return null
  }
}
