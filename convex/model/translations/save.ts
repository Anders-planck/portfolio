import { type Infer, v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import {
  readDraftRevision,
  readDraftSnapshot,
  saveDraftEdit,
} from '../content/drafts'
import type { Locale } from '../content/locales'
import type { DocumentRef } from '../content/snapshot'
import { saveNoteDraftEdit } from '../notes/drafts'
import { readMarks, writeMarks } from './marks'
import { toTranslationRows } from './rows'
import { toTextHash } from './status'
import { toTranslationEdit, type TranslationEdit } from './translationedit'

/** A translated text is at most as long as a note body can be. */
export const MAX_TRANSLATION_LENGTH = 50_000

/** Most fields one "mark as reviewed" names. */
export const MAX_REVIEWED_FIELDS = 500

export const translationSaveOutcomeValidator = v.union(
  v.object({
    kind: v.literal('saved'),
    savedAt: v.number(),
    revision: v.number(),
  }),
  /** The draft changed since the owner opened it: nothing was written. */
  v.object({ kind: v.literal('stale') }),
  v.object({
    kind: v.literal('refused'),
    reason: v.union(v.literal('no-document'), v.literal('no-such-field')),
  }),
)
export type TranslationSaveOutcome = Infer<
  typeof translationSaveOutcomeValidator
>

export interface TranslationSaveRequest {
  document: DocumentRef
  locale: Locale
  field: string
  text: string
  /** The draft revision the owner was looking at. */
  revision: number
}

/**
 * The draft save of the edit's own collection. The branches repeat the call
 * on purpose: `saveDraftEdit` takes a union keyed by the collection literal,
 * so each collection's content type is only known inside its own case.
 */
function saveEdit(
  ctx: MutationCtx,
  target: { key: string; locale: Locale },
  edit: TranslationEdit,
  now: number,
): Promise<{ revision: number } | null> {
  const { key, locale } = target
  switch (edit.collection) {
    case 'profile':
      return saveDraftEdit(
        ctx,
        {
          collection: 'profile',
          key,
          localeEdit: { locale, content: edit.content },
        },
        now,
      )
    case 'scene':
      return saveDraftEdit(
        ctx,
        {
          collection: 'scene',
          key,
          localeEdit: { locale, content: edit.content },
        },
        now,
      )
    case 'project':
      return saveDraftEdit(
        ctx,
        {
          collection: 'project',
          key,
          localeEdit: { locale, content: edit.content },
        },
        now,
      )
    case 'milestone':
      return saveDraftEdit(
        ctx,
        {
          collection: 'milestone',
          key,
          localeEdit: { locale, content: edit.content },
        },
        now,
      )
    case 'note':
      return saveNoteDraftEdit(
        ctx,
        { key, localeEdit: { locale, content: edit.content } },
        now,
      )
    case 'page': {
      // A page saves the whole chapter list of the locale: the edit always
      // carries it, so the other chapters are sent as they are.
      const { chapters } = edit.content
      return chapters === undefined
        ? Promise.resolve(null)
        : saveDraftEdit(
            ctx,
            {
              collection: 'page',
              key,
              localeEdit: { locale, content: { chapters } },
            },
            now,
          )
    }
  }
}

/**
 * Saves one translated text into the document's draft, through the draft
 * save of its own collection, so every limit and revision rule of that
 * collection applies. Only that field is written. A save for a draft the
 * owner no longer sees (`revision`) writes nothing.
 */
export async function saveTranslation(
  ctx: MutationCtx,
  request: TranslationSaveRequest,
  now: number,
): Promise<TranslationSaveOutcome> {
  const { document, locale, field, text, revision } = request
  const [snapshot, current] = await Promise.all([
    readDraftSnapshot(ctx, document),
    readDraftRevision(ctx, document),
  ])
  if (snapshot === null || current === null) {
    return { kind: 'refused', reason: 'no-document' }
  }
  if (current !== revision) {
    return { kind: 'stale' }
  }
  const edit = toTranslationEdit(snapshot, locale, field, text)
  const saved =
    edit === null
      ? null
      : await saveEdit(ctx, { key: document.key, locale }, edit, now)
  return saved === null
    ? { kind: 'refused', reason: 'no-such-field' }
    : { kind: 'saved', savedAt: now, revision: saved.revision }
}

/**
 * The owner read these translations against the Italian as it is now: marks
 * them reviewed, recording the hash of both texts. A field that is blank in
 * either language, or is not a field of the document, is left alone.
 * Returns how many fields were marked.
 */
export async function markTranslationsReviewed(
  ctx: MutationCtx,
  target: DocumentRef & { locale: Locale; fields: readonly string[] },
  now: number,
): Promise<number> {
  const snapshot = await readDraftSnapshot(ctx, target)
  if (snapshot === null) {
    return 0
  }
  const asked = new Set(target.fields)
  const marks = toTranslationRows(
    snapshot,
    target.locale,
    await readMarks(ctx, target, target.locale),
  )
    .filter(({ field, text }) => asked.has(field) && text.trim() !== '')
    .map(({ field, source, text }) => ({
      field,
      sourceHash: toTextHash(source),
      textHash: toTextHash(text),
      state: 'reviewed' as const,
    }))
  if (marks.length > 0) {
    await writeMarks(ctx, target, marks, now)
  }
  return marks.length
}
