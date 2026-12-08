import type { QueryCtx } from '../../_generated/server'
import { readPublishedSnapshotsOf } from '../content/pointers'
import { toServedSlugs } from './serve'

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
