import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import {
  type DraftEditOf,
  type EditableDraftOf,
  editableDraftQueryOptions,
} from '../../shared/convex/editable-draft-query-options'
import type { Locale } from '../../shared/i18n/locale'

export type EditableMilestoneDraft = EditableDraftOf<'milestone'>
export type MilestoneFields = EditableMilestoneDraft['fields']
export type MilestoneContent = EditableMilestoneDraft['content']
export type MonthOfYear = MilestoneFields['startedOn']
export type FaceNumber = MilestoneFields['faceNumber']

/** One live-save edit: some dates or face and/or some fields of the locale. */
export interface MilestoneEdit {
  fields?: Partial<MilestoneFields>
  content?: Partial<MilestoneContent>
}

/** The draft of one step in one locale. */
export function milestoneDraftQueryOptions(key: string, locale: Locale) {
  return editableDraftQueryOptions({ collection: 'milestone', key }, locale)
}

/** The publish rules on the step's saved draft, live. */
export function milestoneFindingsQueryOptions(key: string) {
  return convexQueryOptions(api.content.getDraftFindings, {
    collection: 'milestone',
    key,
  })
}

/** The `saveDraft` edit for an edit of step `key` in `locale`. */
export function toDraftEditFromMilestoneEdit(
  key: string,
  edit: MilestoneEdit,
  locale: Locale,
): DraftEditOf<'milestone'> {
  return {
    collection: 'milestone',
    key,
    ...(edit.fields === undefined ? {} : { fields: edit.fields }),
    ...(edit.content === undefined
      ? {}
      : { localeEdit: { locale, content: edit.content } }),
  }
}

/** The faces of the Block a step can stand for, in face order. */
export const FACE_NUMBERS: readonly FaceNumber[] = [1, 2, 3, 4]
