import type { QueryCtx } from '../../_generated/server'
import type { Snapshot } from '../content/snapshot'

/** A document's latest entry in the trash, if it is there. */
export function readLatestTrashEntry(
  ctx: QueryCtx,
  { collection, key }: Pick<Snapshot, 'collection' | 'key'>,
) {
  return ctx.db
    .query('trash')
    .withIndex('by_collection_and_key', (query) =>
      query.eq('collection', collection).eq('key', key),
    )
    .order('desc')
    .first()
}
