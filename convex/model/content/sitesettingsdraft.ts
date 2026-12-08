import { type Infer, v } from 'convex/values'

import type { Doc } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { applyLocaleEdit } from './localeedit'
import { localeValidator } from './locales'
import {
  areSiteSettingsFieldsInLimits,
  EMPTY_SITE_SETTINGS_CONTENT_FIELDS,
  EMPTY_SITE_SETTINGS_FIELDS,
  isSiteSettingsContentInLimits,
  siteSettingsContentFieldsValidator,
  siteSettingsFieldsValidator,
  toSiteSettingsFields,
} from './sitesettings'
import type { SnapshotOf } from './snapshot'

/**
 * A live-save edit to the site settings: some shared fields (menu, locales,
 * redirects) and/or the SEO of one locale.
 */
export const siteSettingsDraftEditValidator = v.object({
  collection: v.literal('siteSettings'),
  key: v.string(),
  fields: v.optional(siteSettingsFieldsValidator.partial()),
  localeEdit: v.optional(
    v.object({
      locale: localeValidator,
      content: siteSettingsContentFieldsValidator.partial(),
    }),
  ),
})
export type SiteSettingsDraftEdit = Infer<typeof siteSettingsDraftEditValidator>

/**
 * Applies a live-save edit to the site settings draft, creating it if
 * needed. What the CMS could not have sent (a menu missing a section, too
 * many redirects, a text past its cap) throws and saves nothing; what the
 * owner may type wrongly (an address that is no path) is saved and blocked
 * at publish, so it shows as a finding.
 */
export async function saveSiteSettingsDraftEdit(
  ctx: MutationCtx,
  edit: SiteSettingsDraftEdit,
  savedAt: number,
) {
  if (
    !areSiteSettingsFieldsInLimits(edit.fields ?? {}) ||
    !isSiteSettingsContentInLimits(edit.localeEdit?.content ?? {})
  ) {
    throw new Error('Site settings out of their limits')
  }
  const settings = await findOrCreateSiteSettings(ctx, edit.key, savedAt)
  const revision = settings.revision + 1
  await ctx.db.patch(settings._id, {
    ...edit.fields,
    ...(edit.localeEdit !== undefined && {
      content: applyLocaleEdit(
        settings.content,
        edit.localeEdit,
        EMPTY_SITE_SETTINGS_CONTENT_FIELDS,
      ),
    }),
    revision,
    updatedAt: savedAt,
  })
  return { revision }
}

/** The draft row of the site settings (its revision and save time), or null. */
export function findSiteSettingsDraft(ctx: QueryCtx, key: string) {
  return ctx.db
    .query('siteSettings')
    .withIndex('by_key', (query) => query.eq('key', key))
    .unique()
}

export async function readSiteSettingsDraftSnapshot(
  ctx: QueryCtx,
  key: string,
): Promise<SnapshotOf<'siteSettings'> | null> {
  const draft = await findSiteSettingsDraft(ctx, key)
  return draft === null ? null : toSnapshotFromSiteSettingsRow(draft)
}

function toSnapshotFromSiteSettingsRow(
  settings: Doc<'siteSettings'>,
): SnapshotOf<'siteSettings'> {
  const { menu, isCvButtonVisible, locales, redirects, localizedSlugs } =
    settings
  return {
    collection: 'siteSettings',
    key: settings.key,
    fields: toSiteSettingsFields({
      menu,
      isCvButtonVisible,
      locales,
      redirects,
      localizedSlugs,
    }),
    content: settings.content,
  }
}

async function findOrCreateSiteSettings(
  ctx: MutationCtx,
  key: string,
  savedAt: number,
) {
  const existing = await findSiteSettingsDraft(ctx, key)
  if (existing !== null) {
    return existing
  }
  const settings = {
    key,
    ...EMPTY_SITE_SETTINGS_FIELDS,
    content: [],
    revision: 0,
    updatedAt: savedAt,
  }
  const settingsId = await ctx.db.insert('siteSettings', settings)
  return { _id: settingsId, _creationTime: savedAt, ...settings }
}
