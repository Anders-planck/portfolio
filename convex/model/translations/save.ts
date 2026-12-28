import { type Infer, v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { saveDraftEdit } from '../content/drafts'
import type { Locale } from '../content/locales'
import { areMilestoneContentInLimits } from '../content/milestone'
import { areChapterLabelsInLimits } from '../content/page'
import { areSceneLabelsInLimits } from '../content/scene'
import { isSiteSettingsContentInLimits } from '../content/sitesettings'
import type { DocumentRef } from '../content/snapshot'
import { saveNoteDraftEdit } from '../notes/drafts'
import { readDraftAtRevision } from './draftread'
import { toTranslationEdit, type TranslationEdit } from './translationedit'

/** A translated text is at most as long as a note body can be. */
export const MAX_TRANSLATION_LENGTH = 50_000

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
    reason: v.union(
      v.literal('no-document'),
      v.literal('no-such-field'),
      v.literal('too-long'),
    ),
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
    case 'siteSettings':
      return saveDraftEdit(
        ctx,
        {
          collection: 'siteSettings',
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
 * Whether the edit fits the limits its collection's save checks (pure): past
 * them that save throws, so the text is refused before it is sent. Profile,
 * project and note limits are counts and keys, which a translation never
 * changes.
 */
function isTranslationEditInLimits(edit: TranslationEdit): boolean {
  switch (edit.collection) {
    case 'page':
      return areChapterLabelsInLimits({ chapters: edit.content.chapters ?? [] })
    case 'scene':
      return areSceneLabelsInLimits(edit.content)
    case 'milestone':
      return areMilestoneContentInLimits(edit.content)
    case 'siteSettings':
      return isSiteSettingsContentInLimits(edit.content)
    case 'profile':
    case 'project':
    case 'note':
      return true
  }
}

/**
 * Saves one translated text into the document's draft, through the draft
 * save of its own collection, so every limit and revision rule of that
 * collection applies. Only that field is written. A save for a draft the
 * owner no longer sees (`revision`) writes nothing; a text past its field's
 * limit is refused as `too-long`.
 */
export async function saveTranslation(
  ctx: MutationCtx,
  request: TranslationSaveRequest,
  now: number,
): Promise<TranslationSaveOutcome> {
  const { document, locale, field, text, revision } = request
  if (text.length > MAX_TRANSLATION_LENGTH) {
    return { kind: 'refused', reason: 'too-long' }
  }
  const draft = await readDraftAtRevision(ctx, document, revision)
  if (draft.kind !== 'ready') {
    return draft
  }
  const edit = toTranslationEdit(draft.snapshot, locale, field, text)
  if (edit !== null && !isTranslationEditInLimits(edit)) {
    return { kind: 'refused', reason: 'too-long' }
  }
  const saved =
    edit === null
      ? null
      : await saveEdit(ctx, { key: document.key, locale }, edit, now)
  return saved === null
    ? { kind: 'refused', reason: 'no-such-field' }
    : { kind: 'saved', savedAt: now, revision: saved.revision }
}
