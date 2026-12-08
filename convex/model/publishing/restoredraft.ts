import type { MutationCtx } from '../../_generated/server'
import { saveAppearanceDraftEdit } from '../content/appearancedraft'
import {
  pickMilestoneContentFields,
  toMilestoneFields,
} from '../content/milestone'
import { saveMilestoneDraftEdit } from '../content/milestonedraft'
import { pickPageContentFields } from '../content/page'
import { savePageDraftEdit } from '../content/pagedraft'
import { pickProfileContentFields } from '../content/profile'
import { saveProfileDraftEdit } from '../content/profiledraft'
import { pickProjectContentFields } from '../content/project'
import { saveProjectDraftEdit } from '../content/projectdraft'
import { pickSceneContentFields } from '../content/scene'
import { saveSceneDraftEdit } from '../content/scenedraft'
import { pickSiteSettingsContentFields } from '../content/sitesettings'
import { saveSiteSettingsDraftEdit } from '../content/sitesettingsdraft'
import type { Snapshot, SnapshotOf } from '../content/snapshot'
import { saveNoteDraftEdit } from '../notes/drafts'
import { pickNoteContentFields } from '../notes/fields'
import { dropDraftLocalesOutside } from './droplocales'

/**
 * Makes a document's draft exactly a snapshot: a past version brought back,
 * or a document taken out of the trash. The shared fields and each locale
 * are written through the collection's own draft save, so the draft's
 * revision moves like after any edit; locales the draft has and the snapshot
 * does not are removed. Nothing goes live: the owner publishes it.
 */
export async function restoreDraftFromSnapshot(
  ctx: MutationCtx,
  snapshot: Snapshot,
  now: number,
) {
  await writeSnapshot(ctx, snapshot, now)
  await dropDraftLocalesOutside(
    ctx,
    snapshot,
    snapshot.content.map(({ locale }) => locale),
  )
}

async function writeSnapshot(
  ctx: MutationCtx,
  snapshot: Snapshot,
  now: number,
) {
  switch (snapshot.collection) {
    case 'profile':
      return writeProfile(ctx, snapshot, now)
    case 'note':
      return writeNote(ctx, snapshot, now)
    case 'page':
      return writePage(ctx, snapshot, now)
    case 'scene':
      return writeScene(ctx, snapshot, now)
    case 'project':
      return writeProject(ctx, snapshot, now)
    case 'milestone':
      return writeMilestone(ctx, snapshot, now)
    case 'appearance':
      return saveAppearanceDraftEdit(ctx, snapshot, now)
    case 'siteSettings':
      return writeSiteSettings(ctx, snapshot, now)
  }
}

async function writeProfile(
  ctx: MutationCtx,
  { collection, key, fields, content }: SnapshotOf<'profile'>,
  now: number,
) {
  await saveProfileDraftEdit(ctx, { collection, key, fields }, now)
  for (const { locale, ...record } of content) {
    await saveProfileDraftEdit(
      ctx,
      {
        collection,
        key,
        localeEdit: { locale, content: pickProfileContentFields(record) },
      },
      now,
    )
  }
}

async function writeNote(
  ctx: MutationCtx,
  { key, fields, content }: SnapshotOf<'note'>,
  now: number,
) {
  await saveNoteDraftEdit(ctx, { key, fields }, now)
  for (const { locale, ...record } of content) {
    await saveNoteDraftEdit(
      ctx,
      { key, localeEdit: { locale, content: pickNoteContentFields(record) } },
      now,
    )
  }
}

async function writePage(
  ctx: MutationCtx,
  { collection, key, fields, content }: SnapshotOf<'page'>,
  now: number,
) {
  await savePageDraftEdit(ctx, { collection, key, fields }, now)
  for (const { locale, ...record } of content) {
    await savePageDraftEdit(
      ctx,
      {
        collection,
        key,
        localeEdit: { locale, content: pickPageContentFields(record) },
      },
      now,
    )
  }
}

async function writeScene(
  ctx: MutationCtx,
  { collection, key, fields, content }: SnapshotOf<'scene'>,
  now: number,
) {
  await saveSceneDraftEdit(ctx, { collection, key, fields }, now)
  for (const { locale, ...record } of content) {
    await saveSceneDraftEdit(
      ctx,
      {
        collection,
        key,
        localeEdit: { locale, content: pickSceneContentFields(record) },
      },
      now,
    )
  }
}

async function writeProject(
  ctx: MutationCtx,
  { collection, key, fields, content }: SnapshotOf<'project'>,
  now: number,
) {
  await saveProjectDraftEdit(ctx, { collection, key, fields }, now)
  for (const { locale, ...record } of content) {
    await saveProjectDraftEdit(
      ctx,
      {
        collection,
        key,
        localeEdit: { locale, content: pickProjectContentFields(record) },
      },
      now,
    )
  }
}

async function writeSiteSettings(
  ctx: MutationCtx,
  { collection, key, fields, content }: SnapshotOf<'siteSettings'>,
  now: number,
) {
  await saveSiteSettingsDraftEdit(ctx, { collection, key, fields }, now)
  for (const { locale, ...record } of content) {
    await saveSiteSettingsDraftEdit(
      ctx,
      {
        collection,
        key,
        localeEdit: { locale, content: pickSiteSettingsContentFields(record) },
      },
      now,
    )
  }
}

async function writeMilestone(
  ctx: MutationCtx,
  { collection, key, fields, content }: SnapshotOf<'milestone'>,
  now: number,
) {
  await saveMilestoneDraftEdit(
    ctx,
    { collection, key, fields: toMilestoneFields(fields) },
    now,
  )
  for (const { locale, ...record } of content) {
    await saveMilestoneDraftEdit(
      ctx,
      {
        collection,
        key,
        localeEdit: { locale, content: pickMilestoneContentFields(record) },
      },
      now,
    )
  }
}
