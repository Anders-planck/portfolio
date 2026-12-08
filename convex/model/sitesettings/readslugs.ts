import type { QueryCtx } from '../../_generated/server'
import { readPublishedSnapshotsOf } from '../content/pointers'
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { toRetiredSlugs, toServedSlugs } from './serve'

/** How many earlier versions of a document are read for its retired addresses. */
const MAX_PAST_VERSIONS = 50

/**
 * The addresses the live projects and notes have per language, read from
 * their published copy (resolution 19). One read for the public site's
 * shell, the sitemap and the language menu.
 */
export async function readServedSlugs(ctx: QueryCtx) {
  const [projects, notes] = await Promise.all([
    readPublishedSnapshotsOf(ctx, 'project'),
    readPublishedSnapshotsOf(ctx, 'note'),
  ])
  return toServedSlugs(
    projects.flatMap((snapshot) =>
      snapshot.collection === 'project' ? [snapshot] : [],
    ),
    notes.flatMap((snapshot) =>
      snapshot.collection === 'note' ? [snapshot] : [],
    ),
  )
}

/**
 * The addresses live projects and notes had before and no longer have, from
 * their last versions: the site sends each to the current address.
 */
export async function readRetiredSlugs(ctx: QueryCtx) {
  const [projects, notes] = await Promise.all([
    readPublishedSnapshotsOf(ctx, 'project'),
    readPublishedSnapshotsOf(ctx, 'note'),
  ])
  const liveProjects = projects.flatMap((snapshot) =>
    snapshot.collection === 'project' ? [snapshot] : [],
  )
  const liveNotes = notes.flatMap((snapshot) =>
    snapshot.collection === 'note' ? [snapshot] : [],
  )
  const past = await Promise.all(
    [...liveProjects, ...liveNotes].map(async ({ collection, key }) => {
      const versions = await ctx.db
        .query('versions')
        .withIndex('by_collection_and_key', (query) =>
          query.eq('collection', collection).eq('key', key),
        )
        .order('desc')
        .take(MAX_PAST_VERSIONS)
      return versions.map(({ snapshot }) => toSnapshotFromStored(snapshot))
    }),
  )
  return toRetiredSlugs(
    liveProjects,
    liveNotes,
    past
      .flat()
      .flatMap((snapshot) =>
        snapshot.collection === 'project' || snapshot.collection === 'note'
          ? [snapshot]
          : [],
      ),
  )
}
