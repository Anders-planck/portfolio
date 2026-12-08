import { type Infer, v } from 'convex/values'

import { pickNoteContentFields } from '../notes/fields'
import {
  storedProjectContentFieldsValidator,
  storedProjectFieldsValidator,
  toProjectContentRecord,
  toProjectFields,
} from './project'
import {
  siteSettingsContentFieldsValidator,
  storedSiteSettingsFieldsValidator,
  toSiteSettingsFields,
} from './sitesettings'
import {
  appearanceShape,
  milestoneShape,
  pageShape,
  profileShape,
  sceneShape,
  type Snapshot,
  storedNoteShape,
  toSnapshotShape,
} from './snapshot'

/** What a version row may hold: a project or site settings saved before a
 * field was added lack it; `toSnapshotFromStored` fills it in on every read. */
export const storedSnapshotValidator = v.union(
  profileShape,
  storedNoteShape,
  pageShape,
  sceneShape,
  toSnapshotShape(
    'project',
    storedProjectFieldsValidator,
    storedProjectContentFieldsValidator.fields,
  ),
  milestoneShape,
  appearanceShape,
  toSnapshotShape(
    'siteSettings',
    storedSiteSettingsFieldsValidator,
    siteSettingsContentFieldsValidator.fields,
  ),
)
export type StoredSnapshot = Infer<typeof storedSnapshotValidator>

export function toSnapshotFromStored(stored: StoredSnapshot): Snapshot {
  if (stored.collection === 'siteSettings') {
    return { ...stored, fields: toSiteSettingsFields(stored.fields) }
  }
  if (stored.collection === 'note') {
    return {
      ...stored,
      content: stored.content.map((record) => ({
        ...pickNoteContentFields(record),
        locale: record.locale,
      })),
    }
  }
  if (stored.collection !== 'project') {
    return stored
  }
  return {
    ...stored,
    fields: toProjectFields(stored.fields),
    content: stored.content.map((record) => toProjectContentRecord(record)),
  }
}
