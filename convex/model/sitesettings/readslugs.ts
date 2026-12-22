import type { QueryCtx } from '../../_generated/server'
import { readPublishedSnapshotsOf } from '../content/pointers'
import { toRetiredSlugs, toServedSlugs } from './serve'

/** The newest retired addresses served: well above the renames of one site. */
const MAX_RETIRED_ADDRESSES = 1000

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
 * The addresses live projects and notes had before and no longer have: the
 * site sends each to the current address.
 */
export async function readRetiredSlugs(ctx: QueryCtx) {
  const [projects, notes, retired] = await Promise.all([
    readPublishedSnapshotsOf(ctx, 'project'),
    readPublishedSnapshotsOf(ctx, 'note'),
    ctx.db.query('retiredAddresses').order('desc').take(MAX_RETIRED_ADDRESSES),
  ])
  return toRetiredSlugs(
    projects.flatMap((snapshot) =>
      snapshot.collection === 'project' ? [snapshot] : [],
    ),
    notes.flatMap((snapshot) =>
      snapshot.collection === 'note' ? [snapshot] : [],
    ),
    retired,
  )
}
