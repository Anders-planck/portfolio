import { EMPTY_NOTE_FIELDS } from '../notes/fields'
import { EMPTY_APPEARANCE_FIELDS } from './appearancecollection'
import { EMPTY_MILESTONE_FIELDS } from './milestone'
import { EMPTY_PAGE_FIELDS } from './page'
import { EMPTY_PROFILE_FIELDS } from './profile'
import { EMPTY_PROJECT_FIELDS } from './project'
import { EMPTY_SCENE_FIELDS } from './scene'
import { EMPTY_SITE_SETTINGS_FIELDS } from './sitesettings'
import type { DocumentRef, Snapshot } from './snapshot'

/**
 * A document as it was before its first publish (pure): the values its editor
 * opens on, with no copy in any locale. For the appearance and the site
 * settings these are the defaults the site shows until one is published.
 */
export function toInitialSnapshot({ collection, key }: DocumentRef): Snapshot {
  // One case per collection, so each snapshot keeps its own fields' type.
  switch (collection) {
    case 'profile':
      return { collection, key, fields: EMPTY_PROFILE_FIELDS, content: [] }
    case 'note':
      return { collection, key, fields: EMPTY_NOTE_FIELDS, content: [] }
    case 'page':
      return { collection, key, fields: EMPTY_PAGE_FIELDS, content: [] }
    case 'scene':
      return { collection, key, fields: EMPTY_SCENE_FIELDS, content: [] }
    case 'project':
      return { collection, key, fields: EMPTY_PROJECT_FIELDS, content: [] }
    case 'milestone':
      return { collection, key, fields: EMPTY_MILESTONE_FIELDS, content: [] }
    case 'appearance':
      return { collection, key, fields: EMPTY_APPEARANCE_FIELDS, content: [] }
    case 'siteSettings':
      return {
        collection,
        key,
        fields: EMPTY_SITE_SETTINGS_FIELDS,
        content: [],
      }
  }
}
