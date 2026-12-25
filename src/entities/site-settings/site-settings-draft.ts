import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import {
  type DraftEditOf,
  type EditableDraftOf,
  editableDraftQueryOptions,
} from '../../shared/convex/editable-draft-query-options'
import type { Locale } from '../../shared/i18n/locale'

/** The menu, languages, redirects and SEO are one document: `siteSettings/site`. */
export const SITE_SETTINGS_DOCUMENT = {
  collection: 'siteSettings',
  key: 'site',
} as const

export type EditableSiteSettingsDraft = EditableDraftOf<'siteSettings'>
export type SiteSettingsFields = EditableSiteSettingsDraft['fields']
export type SiteSettingsContent = EditableSiteSettingsDraft['content']
export type SiteRedirect = SiteSettingsFields['redirects'][number]
export type SiteLabels = NonNullable<SiteSettingsContent['labels']>
export type SeoPageKey = keyof SiteSettingsContent['seo']

/** One live-save edit: the shared settings and/or the SEO texts of the locale. */
export interface SiteSettingsEdit {
  fields?: Partial<SiteSettingsFields>
  content?: Partial<SiteSettingsContent>
}

/** The draft of the site settings, the SEO texts in `locale`. */
/** The publish rules on the saved draft, live (each redirect's error). */
export function siteSettingsFindingsQueryOptions() {
  return convexQueryOptions(
    api.content.getDraftFindings,
    SITE_SETTINGS_DOCUMENT,
  )
}

export function siteSettingsDraftQueryOptions(locale: Locale) {
  return editableDraftQueryOptions(SITE_SETTINGS_DOCUMENT, locale)
}

/** The limits saving checks (`siteSettings.getEditorLimits`). */
export function siteSettingsLimitsQueryOptions() {
  return convexQueryOptions(api.siteSettings.getEditorLimits, {})
}

export type SiteSettingsLimits = FunctionReturnType<
  typeof api.siteSettings.getEditorLimits
>

/** The `saveDraft` edit for an edit of the site settings in `locale`. */
export function toDraftEditFromSiteSettingsEdit(
  edit: SiteSettingsEdit,
  locale: Locale,
): DraftEditOf<'siteSettings'> {
  return {
    ...SITE_SETTINGS_DOCUMENT,
    ...(edit.fields === undefined ? {} : { fields: edit.fields }),
    ...(edit.content === undefined
      ? {}
      : { localeEdit: { locale, content: edit.content } }),
  }
}
