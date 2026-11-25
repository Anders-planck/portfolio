import { queryOptions } from '@tanstack/react-query'
import type { FunctionArgs, FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from './convex-query-options'
import { isOfCollection } from './is-of-collection'

type EditableDraft = FunctionReturnType<typeof api.content.getEditableDraft>
type Collection = EditableDraft['collection']
type Locale = FunctionArgs<typeof api.content.getEditableDraft>['locale']

/** What a CMS editor of `collection` opens: its draft in one locale. */
export type EditableDraftOf<C extends Collection> = Extract<
  EditableDraft,
  { collection: C }
>

/** One live-save edit, as `content.saveDraft` takes it. */
export type DraftEditOf<C extends Collection> = Extract<
  FunctionArgs<typeof api.content.saveDraft>['edit'],
  { collection: C }
>

/**
 * The draft a CMS editor opens: one document in one locale, live. The store
 * answers for any collection; this narrows the answer to the one asked for.
 */
export function editableDraftQueryOptions<C extends Collection>(
  document: { collection: C; key: string },
  locale: Locale,
) {
  return queryOptions({
    ...convexQueryOptions(api.content.getEditableDraft, {
      ...document,
      locale,
    }),
    select: (draft: EditableDraft): EditableDraftOf<C> => {
      if (!isOfCollection(draft, document.collection)) {
        throw new Error(`Expected a ${document.collection} draft`)
      }
      return draft
    },
  })
}
