import type { MutationCtx } from '../../_generated/server'
import { type Locale, LOCALES } from '../content/locales'
import { findMilestoneDraft } from '../content/milestonedraft'
import { findPageDraft } from '../content/pagedraft'
import { findProfileDraft } from '../content/profiledraft'
import { findProjectDraft } from '../content/projectdraft'
import { findSceneDraft } from '../content/scenedraft'
import { findSiteSettingsDraft } from '../content/sitesettingsdraft'
import type { DocumentRef, Snapshot } from '../content/snapshot'
import { findNote } from '../notes/drafts'

/**
 * The locales a restore of `snapshot` deletes from `draft`: the ones the
 * draft has copy in and the snapshot has none (pure; what the restore
 * dialog names).
 */
export function toDroppedLocales(
  draft: Pick<Snapshot, 'content'>,
  snapshot: Pick<Snapshot, 'content'>,
): Locale[] {
  const kept = snapshot.content.map(({ locale }) => locale)
  return LOCALES.filter(
    (locale) =>
      !kept.includes(locale) &&
      draft.content.some((record) => record.locale === locale),
  )
}

/**
 * Removes the locales of a document's draft that are not in `kept` (a
 * restore makes the draft exactly a snapshot, and a locale the snapshot has
 * no copy of must not stay). Revisions are left to the saves around it.
 */
export async function dropDraftLocalesOutside(
  ctx: MutationCtx,
  { collection, key }: DocumentRef,
  kept: readonly Locale[],
) {
  const dropped = LOCALES.filter((locale) => !kept.includes(locale))
  if (dropped.length === 0) {
    return
  }
  switch (collection) {
    case 'profile':
      return dropProfileLocales(ctx, key, dropped)
    case 'note':
      return dropNoteLocales(ctx, key, dropped)
    case 'page':
      return dropPageLocales(ctx, key, dropped)
    case 'scene':
      return dropSceneLocales(ctx, key, dropped)
    case 'project':
      return dropProjectLocales(ctx, key, dropped)
    case 'milestone':
      return dropMilestoneLocales(ctx, key, dropped)
    case 'siteSettings':
      return dropSiteSettingsLocales(ctx, key, dropped)
    // The appearance has no per-locale content.
    case 'appearance':
      return
  }
}

async function dropProfileLocales(
  ctx: MutationCtx,
  key: string,
  dropped: readonly Locale[],
) {
  const profile = await findProfileDraft(ctx, key)
  if (profile === null) {
    return
  }
  for (const locale of dropped) {
    const record = await ctx.db
      .query('profileContent')
      .withIndex('by_profile_and_locale', (query) =>
        query.eq('profileId', profile._id).eq('locale', locale),
      )
      .unique()
    if (record !== null) {
      await ctx.db.delete(record._id)
    }
  }
}

async function dropNoteLocales(
  ctx: MutationCtx,
  key: string,
  dropped: readonly Locale[],
) {
  const note = await findNote(ctx, key)
  if (note === null) {
    return
  }
  for (const locale of dropped) {
    const record = await ctx.db
      .query('noteContent')
      .withIndex('by_note_and_locale', (query) =>
        query.eq('noteId', note._id).eq('locale', locale),
      )
      .unique()
    if (record !== null) {
      await ctx.db.delete(record._id)
    }
  }
}

async function dropPageLocales(
  ctx: MutationCtx,
  key: string,
  dropped: readonly Locale[],
) {
  const page = await findPageDraft(ctx, key)
  if (page === null) {
    return
  }
  const chapters = await ctx.db
    .query('chapters')
    .withIndex('by_page_and_order', (query) => query.eq('pageId', page._id))
    .take(MAX_CHAPTERS_READ)
  for (const chapter of chapters) {
    const copies = await ctx.db
      .query('chapterContent')
      .withIndex('by_chapter_and_locale', (query) =>
        query.eq('chapterId', chapter._id),
      )
      .take(LOCALES.length)
    for (const copy of copies.filter(({ locale }) =>
      dropped.includes(locale),
    )) {
      await ctx.db.delete(copy._id)
    }
  }
}

/** Above the chapters a page holds (`MAX_PAGE_CHAPTERS`). */
const MAX_CHAPTERS_READ = 50

async function dropSceneLocales(
  ctx: MutationCtx,
  key: string,
  dropped: readonly Locale[],
) {
  const row = await findSceneDraft(ctx, key)
  if (row !== null) {
    await ctx.db.patch(row._id, {
      content: row.content.filter(({ locale }) => !dropped.includes(locale)),
    })
  }
}

async function dropProjectLocales(
  ctx: MutationCtx,
  key: string,
  dropped: readonly Locale[],
) {
  const row = await findProjectDraft(ctx, key)
  if (row !== null) {
    await ctx.db.patch(row._id, {
      content: row.content.filter(({ locale }) => !dropped.includes(locale)),
    })
  }
}

async function dropSiteSettingsLocales(
  ctx: MutationCtx,
  key: string,
  dropped: readonly Locale[],
) {
  const row = await findSiteSettingsDraft(ctx, key)
  if (row !== null) {
    await ctx.db.patch(row._id, {
      content: row.content.filter(({ locale }) => !dropped.includes(locale)),
    })
  }
}

async function dropMilestoneLocales(
  ctx: MutationCtx,
  key: string,
  dropped: readonly Locale[],
) {
  const row = await findMilestoneDraft(ctx, key)
  if (row !== null) {
    await ctx.db.patch(row._id, {
      content: row.content.filter(({ locale }) => !dropped.includes(locale)),
    })
  }
}
