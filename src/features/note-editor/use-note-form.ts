import { useState } from 'react'

import type { SaveState } from '../../entities/draft/use-draft-autosave'
import type {
  EditableNote,
  NoteContent,
  NoteEdit,
  NoteFields,
} from '../../entities/note/note-draft'
import { toNoteSlug } from '../../entities/note/to-note-slug'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import type { NoteConflict } from './use-note-autosave'

const NOTHING_TYPED: Required<NoteEdit> = { fields: {}, content: {} }

/** The texts another tab may change under this one: the server checks them. */
const CHECKED_TEXTS: readonly NoteConflict['field'][] = [
  'title',
  'summary',
  'body',
]

/**
 * The values the form shows: the saved draft, under what is typed and not yet
 * back from the server. A field the owner has not touched follows what is
 * saved elsewhere (translations, another tab), so an old text is never typed
 * over a newer one. Each change is handed to `queueEdit`, with the saved
 * texts it was typed over.
 *
 * A note never released (nor scheduled) takes its slug from its Italian
 * title, until the owner writes a slug of their own: an address that was
 * ever online, maybe linked or indexed, never moves by itself.
 */
export function useNoteForm({
  draft,
  locale,
  saveState,
  queueEdit,
  pausedTexts = [],
}: {
  draft: EditableNote
  locale: Locale
  saveState: SaveState
  queueEdit: (edit: NoteEdit, typedOver: Partial<NoteContent>) => void
  /** Texts held for a choice, back in their fields after a locale visit. */
  pausedTexts?: readonly { field: keyof NoteContent; mine: string }[]
}) {
  const [typed, setTyped] = useState(() =>
    pausedTexts.length === 0
      ? NOTHING_TYPED
      : {
          fields: {},
          content: Object.fromEntries(
            pausedTexts.map(({ field, mine }) => [field, mine]),
          ),
        },
  )
  const isCaughtUp =
    saveState.kind === 'saved' && draft.savedAt >= (saveState.savedAt ?? 0)
  if (isCaughtUp && typed !== NOTHING_TYPED) {
    setTyped(NOTHING_TYPED)
  }
  const fields = { ...draft.fields, ...typed.fields }
  const content = { ...draft.content, ...typed.content }
  const isSlugFromTitle =
    locale === DEFAULT_LOCALE &&
    !draft.wasReleased &&
    draft.publication.kind === 'draft' &&
    (fields.slug === '' || fields.slug === toNoteSlug(content.title))
  const edit = (noteEdit: NoteEdit) => {
    // A text typed here for the first time was typed over the saved one.
    const typedOver = Object.fromEntries(
      CHECKED_TEXTS.filter(
        (field) =>
          noteEdit.content?.[field] !== undefined &&
          typed.content[field] === undefined,
      ).map((field) => [field, draft.content[field]]),
    )
    setTyped((current) => ({
      fields: { ...current.fields, ...noteEdit.fields },
      content: { ...current.content, ...noteEdit.content },
    }))
    queueEdit(noteEdit, typedOver)
  }
  return {
    fields,
    content,
    editFields: (fieldsEdit: Partial<NoteFields>) => {
      edit({ fields: fieldsEdit })
    },
    editContent: (contentEdit: Partial<NoteContent>) => {
      edit(
        isSlugFromTitle && contentEdit.title !== undefined
          ? {
              fields: { slug: toNoteSlug(contentEdit.title) },
              content: contentEdit,
            }
          : { content: contentEdit },
      )
    },
  }
}

export type NoteForm = ReturnType<typeof useNoteForm>
