import type { Doc } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'
import { MAX_SUGGESTION_ROWS } from './tables'

/** Every suggestion of a document (`collection/key` or `media/<id>`), oldest first. */
export function findSuggestionsOfDocument(
  ctx: QueryCtx,
  documentPath: string,
): Promise<Doc<'aiSuggestions'>[]> {
  return ctx.db
    .query('aiSuggestions')
    .withIndex('by_document_path', (query) =>
      query.eq('documentPath', documentPath),
    )
    .take(MAX_SUGGESTION_ROWS)
}
