import { type Infer, v } from 'convex/values'

import type { QueryCtx } from '../../_generated/server'
import { readDraftRevision, readDraftSnapshot } from '../content/drafts'
import type { Locale } from '../content/locales'
import type { DocumentRef } from '../content/snapshot'
import { readMarks } from './marks'
import { toTranslationRows, translationRowValidator } from './rows'

/** One document side by side: its Italian and one locale, field by field. */
export const translationDocumentValidator = v.union(
  v.object({
    status: v.literal('ready'),
    /** The draft revision the rows were read at; a save must send it back. */
    revision: v.number(),
    rows: v.array(translationRowValidator),
  }),
  v.object({ status: v.literal('missing') }),
)
export type TranslationDocument = Infer<typeof translationDocumentValidator>

export async function readTranslationDocument(
  ctx: QueryCtx,
  ref: DocumentRef,
  locale: Locale,
): Promise<TranslationDocument> {
  const [snapshot, revision] = await Promise.all([
    readDraftSnapshot(ctx, ref),
    readDraftRevision(ctx, ref),
  ])
  if (snapshot === null || revision === null) {
    return { status: 'missing' }
  }
  const marks = await readMarks(ctx, ref, locale)
  return {
    status: 'ready',
    revision,
    rows: toTranslationRows(snapshot, locale, marks),
  }
}
