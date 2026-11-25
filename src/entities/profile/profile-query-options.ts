import { queryOptions } from '@tanstack/react-query'
import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { isOfCollection } from '../../shared/convex/is-of-collection'
import type { Locale } from '../../shared/i18n/locale'

type PublishedDocument = NonNullable<
  FunctionReturnType<typeof api.content.getPublished>
>

/** The published Profile in one locale; `content` is null when untranslated. */
export type PublishedProfile = Extract<
  PublishedDocument,
  { collection: 'profile' }
>

function toPublishedProfile(
  document: PublishedDocument | null,
): PublishedProfile | null {
  return document !== null && isOfCollection(document, 'profile')
    ? document
    : null
}

/** The published Profile in `locale`, live: a publish reaches open pages. */
export function profileQueryOptions(locale: Locale) {
  return queryOptions({
    ...convexQueryOptions(api.content.getPublished, {
      collection: 'profile',
      key: 'main',
      locale,
    }),
    select: toPublishedProfile,
  })
}
