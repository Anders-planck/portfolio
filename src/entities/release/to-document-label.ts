import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'

type Collection = FunctionReturnType<
  typeof api.publishing.getPendingChanges
>['documents'][number]['collection']

/** The documents the code names: their title already says what they are. */
const NAMED_BY_KIND: ReadonlySet<Collection> = new Set([
  'page',
  'scene',
  'appearance',
  'siteSettings',
])

/** The kind on a row's second line; the boards call the rest "Sito". */
export function toKindName(collection: Collection): string {
  return collection !== 'page' && isNamedByKind(collection)
    ? CMS_MESSAGES.navigation.site
    : CMS_PUBLISHING_MESSAGES.collections[collection]
}

export const isNamedByKind = (collection: Collection) =>
  NAMED_BY_KIND.has(collection)

/** "Progetto · Expo Mutual TLS", or "Pagina · Home" as it is. */
export function toKindAndTitle(collection: Collection, title: string): string {
  return isNamedByKind(collection)
    ? title
    : `${CMS_PUBLISHING_MESSAGES.collections[collection]} · ${title}`
}
