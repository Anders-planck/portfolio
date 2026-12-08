import { type Infer, v } from 'convex/values'

import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { type Locale, LOCALES, localeValidator } from './locales'
import {
  EMPTY_PROFILE_CONTENT_FIELDS,
  EMPTY_PROFILE_FIELDS,
  MAX_PROFILE_STATS,
  pickProfileContentFields,
  type ProfileContentFields,
  profileContentFieldsValidator,
  profileFieldsValidator,
} from './profile'
import type { SnapshotOf } from './snapshot'

/** A document has at most one content record per site locale. */
const MAX_LOCALE_RECORDS = LOCALES.length

/**
 * A live-save edit to the Profile: some shared fields and/or some fields of
 * one locale. A document or locale saved for the first time starts from
 * empty values.
 */
export const profileDraftEditValidator = v.object({
  collection: v.literal('profile'),
  key: v.string(),
  fields: v.optional(profileFieldsValidator.partial()),
  localeEdit: v.optional(
    v.object({
      locale: localeValidator,
      content: profileContentFieldsValidator.partial(),
    }),
  ),
})
export type ProfileDraftEdit = Infer<typeof profileDraftEditValidator>

/** Applies a live-save edit to the Profile draft, creating it if needed. */
export async function saveProfileDraftEdit(
  ctx: MutationCtx,
  edit: ProfileDraftEdit,
  savedAt: number,
) {
  // More stats than the header holds is a forged call: nothing is saved.
  if ((edit.localeEdit?.content.stats?.length ?? 0) > MAX_PROFILE_STATS) {
    throw new Error('Too many stats')
  }
  const profile = await findOrCreateProfile(ctx, edit.key, savedAt)
  // Every save moves the revision, so publish can tell whether the draft the
  // owner reviewed is still the current one.
  const revision = profile.revision + 1
  await ctx.db.patch(profile._id, {
    ...edit.fields,
    revision,
    updatedAt: savedAt,
  })
  if (edit.localeEdit !== undefined) {
    await saveProfileContent(ctx, {
      profileId: profile._id,
      ...edit.localeEdit,
      savedAt,
    })
  }
  return { revision }
}

/** The draft row of a Profile document (its revision and save time), or null. */
export function findProfileDraft(ctx: QueryCtx, key: string) {
  return ctx.db
    .query('profile')
    .withIndex('by_key', (query) => query.eq('key', key))
    .unique()
}

/** The current Profile draft as a snapshot, or null if it has none. */
export async function readProfileDraftSnapshot(
  ctx: QueryCtx,
  key: string,
): Promise<SnapshotOf<'profile'> | null> {
  const profile = await findProfileDraft(ctx, key)
  if (profile === null) {
    return null
  }
  const records = await ctx.db
    .query('profileContent')
    .withIndex('by_profile_and_locale', (query) =>
      query.eq('profileId', profile._id),
    )
    .take(MAX_LOCALE_RECORDS)
  const { name, email, links, isAvailable, skills } = profile
  const cvMediaId = profile.cvMediaId ?? null
  return {
    collection: 'profile',
    key,
    fields: { name, email, links, isAvailable, skills, cvMediaId },
    content: records.map(toSnapshotContentFromProfileContent),
  }
}

function toSnapshotContentFromProfileContent(
  record: Doc<'profileContent'>,
): SnapshotOf<'profile'>['content'][number] {
  return { locale: record.locale, ...pickProfileContentFields(record) }
}

async function findOrCreateProfile(
  ctx: MutationCtx,
  key: string,
  savedAt: number,
) {
  const existing = await findProfileDraft(ctx, key)
  if (existing !== null) {
    return existing
  }
  const profile = {
    key,
    ...EMPTY_PROFILE_FIELDS,
    revision: 0,
    updatedAt: savedAt,
  }
  const profileId = await ctx.db.insert('profile', profile)
  return { _id: profileId, ...profile }
}

async function saveProfileContent(
  ctx: MutationCtx,
  edit: {
    profileId: Id<'profile'>
    locale: Locale
    content: Partial<ProfileContentFields>
    savedAt: number
  },
) {
  const { profileId, locale, content, savedAt } = edit
  const record = await ctx.db
    .query('profileContent')
    .withIndex('by_profile_and_locale', (query) =>
      query.eq('profileId', profileId).eq('locale', locale),
    )
    .unique()
  if (record !== null) {
    await ctx.db.patch(record._id, { ...content, updatedAt: savedAt })
    return
  }
  await ctx.db.insert('profileContent', {
    profileId,
    locale,
    ...EMPTY_PROFILE_CONTENT_FIELDS,
    ...content,
    updatedAt: savedAt,
  })
}
