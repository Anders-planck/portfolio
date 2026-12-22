import type { PaginationOptions } from 'convex/server'

import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx } from '../../_generated/server'
import { recordRetiredAddresses } from '../content/retiredaddresses'
import { toDocumentPath } from '../content/snapshot'
import { readVersions } from '../content/versions'

/**
 * Records the retired addresses of the releases that already went live, oldest
 * first: each one against the live site before it. Releases that never went
 * live (scheduled, failed) are not read. Running it again changes nothing.
 */
export async function backfillReleasePage(
  ctx: MutationCtx,
  paginationOpts: PaginationOptions,
  previousId: Id<'releases'> | null,
) {
  const page = await ctx.db
    .query('releases')
    .withIndex('by_status_and_published_at', (query) =>
      query.eq('status', 'published'),
    )
    .paginate(paginationOpts)
  let previous = previousId === null ? null : await ctx.db.get(previousId)
  for (const release of page.page) {
    if (previous?.status === 'published' && release.status === 'published') {
      await recordReplaced(ctx, previous.liveVersionIds, release.liveVersionIds)
    }
    previous = release
  }
  return {
    isDone: page.isDone,
    cursor: page.continueCursor,
    previousId: previous?._id ?? null,
  }
}

async function recordReplaced(
  ctx: MutationCtx,
  beforeIds: Id<'versions'>[],
  afterIds: Id<'versions'>[],
) {
  const before = await readVersions(
    ctx,
    beforeIds.filter((id) => !afterIds.includes(id)),
  )
  const after = await readVersions(
    ctx,
    afterIds.filter((id) => !beforeIds.includes(id)),
  )
  const byDocument = new Map<string, Doc<'versions'>>(
    after.map((version) => [toDocumentPath(version), version]),
  )
  for (const version of before) {
    await recordRetiredAddresses(
      ctx,
      version,
      byDocument.get(toDocumentPath(version)) ?? null,
    )
  }
}
