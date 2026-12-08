import type { Doc } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'
import type { Locale } from '../content/locales'
import type { Snapshot } from '../content/snapshot'
import { toTranslationFields } from '../translations/fields'
import { readMarks } from '../translations/marks'
import { toTextHash } from '../translations/status'
import { isTranslationMode } from './modes'
import { findSuggestionsOfDocument } from './rows'

/**
 * The AI-written text of the documents of a publish that the owner has not
 * reviewed (the unreviewed-AI rule, ADR 0006): a proposal still waiting for
 * a decision, and an accepted translation that is still the assistant's own
 * words and has no "rivista" mark. The rule context gets them from here.
 */

export interface UnreviewedAiText {
  collection: Snapshot['collection']
  key: string
  field: string
  locale: Locale
}

type FieldSuggestion = Doc<'aiSuggestions'> & {
  target: Extract<Doc<'aiSuggestions'>['target'], { kind: 'field' }>
}

function isFieldSuggestion(row: Doc<'aiSuggestions'>): row is FieldSuggestion {
  return row.target.kind === 'field'
}

/** An accepted translation nobody has read yet, and nobody has edited since. */
async function isUnreadAcceptedTranslation(
  ctx: QueryCtx,
  snapshot: Snapshot,
  row: FieldSuggestion,
): Promise<boolean> {
  if (row.status !== 'accepted' || !isTranslationMode(row.mode)) {
    return false
  }
  const { field, locale } = row.target
  const current = toTranslationFields(snapshot, locale).find(
    (entry) => entry.field === field,
  )
  const aiHash = toTextHash(row.after)
  if (current === undefined || toTextHash(current.text) !== aiHash) {
    return false
  }
  const marks = await readMarks(ctx, snapshot, locale)
  return !marks.some(
    (mark) =>
      mark.field === field &&
      mark.state === 'reviewed' &&
      mark.textHash === aiHash,
  )
}

async function readUnreviewedOfSnapshot(
  ctx: QueryCtx,
  snapshot: Snapshot,
): Promise<UnreviewedAiText[]> {
  const rows = (
    await findSuggestionsOfDocument(
      ctx,
      `${snapshot.collection}/${snapshot.key}`,
    )
  ).filter(isFieldSuggestion)
  const flagged = await Promise.all(
    rows.map(
      async (row) =>
        row.status === 'ready' ||
        (await isUnreadAcceptedTranslation(ctx, snapshot, row)),
    ),
  )
  return rows
    .filter((_, position) => flagged[position] === true)
    .map(({ target }) => ({
      collection: target.collection,
      key: target.key,
      field: target.field,
      locale: target.locale,
    }))
}

export async function readUnreviewedAiTexts(
  ctx: QueryCtx,
  snapshots: readonly Snapshot[],
): Promise<UnreviewedAiText[]> {
  const perDocument = await Promise.all(
    snapshots.map((snapshot) => readUnreviewedOfSnapshot(ctx, snapshot)),
  )
  return perDocument.flat()
}
