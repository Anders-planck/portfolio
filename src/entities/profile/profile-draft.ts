import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import {
  type DraftEditOf,
  type EditableDraftOf,
  editableDraftQueryOptions,
} from '../../shared/convex/editable-draft-query-options'
import type { Locale } from '../../shared/i18n/locale'

/** The Profile is one document (ADR 0003): collection `profile`, key `main`. */
export const PROFILE_DOCUMENT = { collection: 'profile', key: 'main' } as const

export type EditableProfileDraft = EditableDraftOf<'profile'>
export type ProfileFields = EditableProfileDraft['fields']
export type ProfileContent = EditableProfileDraft['content']
export type ProfileLink = ProfileFields['links'][number]
export type ProfileStat = ProfileContent['stats'][number]

/** One live-save edit: some shared fields and/or some fields of the locale. */
export interface ProfileEdit {
  fields?: Partial<ProfileFields>
  content?: Partial<ProfileContent>
}

/** The draft the editor opens in one locale. */
export function profileDraftQueryOptions(locale: Locale) {
  return editableDraftQueryOptions(PROFILE_DOCUMENT, locale)
}

/** The publish rules on the saved draft, live (the Profile's checks). */
export function profileFindingsQueryOptions() {
  return convexQueryOptions(api.content.getDraftFindings, PROFILE_DOCUMENT)
}

/** The `saveDraft` edit for an edit of the Profile in `locale`. */
export function toDraftEditFromProfileEdit(
  edit: ProfileEdit,
  locale: Locale,
): DraftEditOf<'profile'> {
  return {
    ...PROFILE_DOCUMENT,
    ...(edit.fields === undefined ? {} : { fields: edit.fields }),
    ...(edit.content === undefined
      ? {}
      : { localeEdit: { locale, content: edit.content } }),
  }
}
