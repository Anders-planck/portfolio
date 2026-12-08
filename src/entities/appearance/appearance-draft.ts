import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import {
  type DraftEditOf,
  type EditableDraftOf,
  editableDraftQueryOptions,
} from '../../shared/convex/editable-draft-query-options'
import { DEFAULT_LOCALE } from '../../shared/i18n/locale'

/** The site's theme and motion are one document (ADR 0003): `appearance/site`. */
export const APPEARANCE_DOCUMENT = {
  collection: 'appearance',
  key: 'site',
} as const

export type EditableAppearanceDraft = EditableDraftOf<'appearance'>
export type AppearanceFields = EditableAppearanceDraft['fields']
export type ThemeFields = AppearanceFields['theme']
export type MotionFields = AppearanceFields['motion']

/** The appearance has no copy to translate: one draft serves every locale. */
export function appearanceDraftQueryOptions() {
  return editableDraftQueryOptions(APPEARANCE_DOCUMENT, DEFAULT_LOCALE)
}

/** The ranges the CMS inputs stay within (`appearance.getEditorLimits`). */
export function appearanceLimitsQueryOptions() {
  return convexQueryOptions(api.appearance.getEditorLimits, {})
}

export type AppearanceLimits = FunctionReturnType<
  typeof api.appearance.getEditorLimits
>

/** One live-save edit: the theme and/or the motion params, each replaced whole. */
export interface AppearanceEdit {
  fields?: Partial<AppearanceFields> | undefined
}

/** The `saveDraft` edit for an edit of the appearance. */
export function toDraftEditFromAppearanceEdit(
  edit: AppearanceEdit,
): DraftEditOf<'appearance'> {
  return {
    ...APPEARANCE_DOCUMENT,
    ...(edit.fields === undefined ? {} : { fields: edit.fields }),
  }
}
