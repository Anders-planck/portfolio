import { type Infer, v } from 'convex/values'

import type { Doc } from '../../_generated/dataModel'
import type { MutationCtx } from '../../_generated/server'
import { LOCALES, localeValidator } from './locales'
import { localizedSlugKindValidator } from './localizedslug'
import type { Snapshot } from './snapshot'
import { toSnapshotFromStored } from './storedsnapshot'

/**
 * The addresses projects and notes stopped answering at, written when a
 * release goes live, so only addresses that were public are ever redirected.
 * `key` is the document's own key, which a rename never changes.
 */
export const retiredAddressValidator = v.object({
  collection: localizedSlugKindValidator,
  key: v.string(),
  locale: localeValidator,
  slug: v.string(),
})
export type RetiredAddress = Infer<typeof retiredAddressValidator>

/** Where the public site answers for a version, language by language. */
function toAddresses(snapshot: Snapshot): RetiredAddress[] {
  if (snapshot.collection !== 'project' && snapshot.collection !== 'note') {
    return []
  }
  if (snapshot.collection === 'project' && snapshot.fields.isHidden) {
    return []
  }
  const { collection, key, content } = snapshot
  const own = collection === 'note' ? snapshot.fields.slug : key
  return LOCALES.flatMap((locale) =>
    [own, content.find((entry) => entry.locale === locale)?.seoSlug ?? '']
      .filter((slug) => slug !== '')
      .map((slug) => ({ collection, key, locale, slug })),
  )
}

/**
 * Records what `before` answered at and `after` (null: unpublished) does not.
 * One row per address: the document that left it last holds it.
 */
export async function recordRetiredAddresses(
  ctx: MutationCtx,
  before: Doc<'versions'>,
  after: Doc<'versions'> | null,
) {
  const kept =
    after === null ? [] : toAddresses(toSnapshotFromStored(after.snapshot))
  const lost = toAddresses(toSnapshotFromStored(before.snapshot)).filter(
    ({ locale, slug }) =>
      !kept.some((entry) => entry.locale === locale && entry.slug === slug),
  )
  for (const address of lost) {
    const row = await ctx.db
      .query('retiredAddresses')
      .withIndex('by_address', (query) =>
        query
          .eq('collection', address.collection)
          .eq('locale', address.locale)
          .eq('slug', address.slug),
      )
      .unique()
    if (row === null) {
      await ctx.db.insert('retiredAddresses', address)
    } else {
      await ctx.db.patch(row._id, { key: address.key })
    }
  }
}
