import type { Doc } from '../../_generated/dataModel'
import type { MutationCtx } from '../../_generated/server'
import type { Locale } from '../content/locales'
import type { LocalizedSlug } from '../content/localizedslug'
import { findPublishedPointer } from '../content/pointers'
import { findProjectDraft } from '../content/projectdraft'
import {
  SITE_SETTINGS_KEY,
  toSiteSettingsFields,
} from '../content/sitesettings'
import { findSiteSettingsDraft } from '../content/sitesettingsdraft'
import type { StoredSnapshot } from '../content/storedsnapshot'
import { readNoteDrafts } from '../notes/drafts'

/**
 * Moves the per-language addresses that ticket 16's first design kept in the
 * site settings (`localizedSlugs`) into the copy of the project or note they
 * belong to (`seoSlug`, resolution 19), the one place a slug lives now.
 *
 * It is idempotent: a language that already has a slug keeps it, and once
 * the entries are moved they are removed from the settings, so a second run
 * finds nothing. The draft entries are applied first, so the owner's latest
 * choice wins over the published one; the published entries also go into the
 * live versions (a version row is patched in place), so the public site
 * keeps its addresses without a new publish. An entry for a language the
 * document has no copy in is dropped: a slug has no page without a copy.
 */

/** Copies (drafts and live versions) that received a slug. */
export interface MoveSlugsOutcome {
  moved: number
}

/** The copies of `content` that lack a slug, given the ones of their language. */
function toContentWithSlugs<
  Record extends { locale: Locale; seoSlug?: string | undefined },
>(content: readonly Record[], entries: readonly LocalizedSlug[]): Record[] {
  return content.map((record) => {
    const entry = entries.find(({ locale }) => locale === record.locale)
    return entry !== undefined && (record.seoSlug ?? '') === ''
      ? { ...record, seoSlug: entry.slug }
      : record
  })
}

function countChanged(before: readonly object[], after: readonly object[]) {
  return after.filter((record, position) => record !== before[position]).length
}

/** A stored snapshot with the slugs of its own document applied. */
export function toSnapshotWithSlugs(
  stored: StoredSnapshot,
  entries: readonly LocalizedSlug[],
): StoredSnapshot {
  if (stored.collection === 'project') {
    const own = entries.filter(
      ({ kind, key }) => kind === 'project' && key === stored.key,
    )
    return { ...stored, content: toContentWithSlugs(stored.content, own) }
  }
  if (stored.collection === 'note') {
    const own = entries.filter(
      ({ kind, key }) => kind === 'note' && key === stored.fields.slug,
    )
    return { ...stored, content: toContentWithSlugs(stored.content, own) }
  }
  return stored
}

function listContent(snapshot: StoredSnapshot): readonly object[] {
  return snapshot.collection === 'project' || snapshot.collection === 'note'
    ? snapshot.content
    : []
}

async function moveIntoProjectDraft(
  ctx: MutationCtx,
  entry: LocalizedSlug,
): Promise<number> {
  const project = await findProjectDraft(ctx, entry.key)
  if (project === null) {
    return 0
  }
  const content = toContentWithSlugs(project.content, [entry])
  const moved = countChanged(project.content, content)
  if (moved > 0) {
    await ctx.db.patch(project._id, {
      content,
      revision: project.revision + 1,
    })
  }
  return moved
}

async function moveIntoNoteDraft(
  ctx: MutationCtx,
  entry: LocalizedSlug,
): Promise<number> {
  const note = (await readNoteDrafts(ctx)).find(
    ({ slug }) => slug === entry.key,
  )
  if (note === undefined) {
    return 0
  }
  const record = await ctx.db
    .query('noteContent')
    .withIndex('by_note_and_locale', (query) =>
      query.eq('noteId', note._id).eq('locale', entry.locale),
    )
    .unique()
  if (record === null || (record.seoSlug ?? '') !== '') {
    return 0
  }
  await ctx.db.patch(record._id, { seoSlug: entry.slug })
  await ctx.db.patch(note._id, { revision: note.revision + 1 })
  return 1
}

/** Puts the entries into the live version of each project and note they name. */
async function moveIntoLiveVersions(
  ctx: MutationCtx,
  entries: readonly LocalizedSlug[],
): Promise<number> {
  if (entries.length === 0) {
    return 0
  }
  const pointers = (
    await Promise.all(
      (['project', 'note'] as const).map((collection) =>
        ctx.db
          .query('publishedPointers')
          .withIndex('by_collection_and_key', (query) =>
            query.eq('collection', collection),
          )
          .collect(),
      ),
    )
  ).flat()
  let moved = 0
  for (const pointer of pointers) {
    const version = await ctx.db.get(pointer.versionId)
    if (version === null) {
      continue
    }
    const snapshot = toSnapshotWithSlugs(version.snapshot, entries)
    const changed = countChanged(
      listContent(version.snapshot),
      listContent(snapshot),
    )
    if (changed > 0) {
      await ctx.db.patch(version._id, { snapshot })
      moved += changed
    }
  }
  return moved
}

async function removeOldSlugs(
  ctx: MutationCtx,
  draft: Doc<'siteSettings'> | null,
  live: Doc<'versions'> | null,
) {
  if (draft?.localizedSlugs !== undefined) {
    await ctx.db.patch(draft._id, { localizedSlugs: undefined })
  }
  if (
    live?.snapshot.collection === 'siteSettings' &&
    live.snapshot.fields.localizedSlugs !== undefined
  ) {
    await ctx.db.patch(live._id, {
      snapshot: {
        ...live.snapshot,
        fields: toSiteSettingsFields(live.snapshot.fields),
      },
    })
  }
}

async function readLiveSiteSettingsVersion(ctx: MutationCtx) {
  const pointer = await findPublishedPointer(ctx, {
    collection: 'siteSettings',
    key: SITE_SETTINGS_KEY,
  })
  return pointer === null ? null : ctx.db.get(pointer.versionId)
}

export async function moveLocalizedSlugs(
  ctx: MutationCtx,
): Promise<MoveSlugsOutcome> {
  const draft = await findSiteSettingsDraft(ctx, SITE_SETTINGS_KEY)
  const live = await readLiveSiteSettingsVersion(ctx)
  const liveEntries =
    live?.snapshot.collection === 'siteSettings'
      ? (live.snapshot.fields.localizedSlugs ?? [])
      : []
  let moved = 0
  for (const entry of [...(draft?.localizedSlugs ?? []), ...liveEntries]) {
    moved +=
      entry.kind === 'project'
        ? await moveIntoProjectDraft(ctx, entry)
        : await moveIntoNoteDraft(ctx, entry)
  }
  moved += await moveIntoLiveVersions(ctx, liveEntries)
  await removeOldSlugs(ctx, draft, live)
  return { moved }
}
