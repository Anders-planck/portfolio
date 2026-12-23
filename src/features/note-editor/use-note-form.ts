import { useState } from 'react'

import type { SaveState } from '../../entities/draft/use-draft-autosave'
import type {
  EditableNote,
  NoteContent,
  NoteEdit,
  NoteFields,
} from '../../entities/note/note-draft'

const NOTHING_TYPED: Required<NoteEdit> = { fields: {}, content: {} }

/**
 * The values the form shows: the saved draft, under what is typed and not yet
 * back from the server. A field the owner has not touched follows what is
 * saved elsewhere (translations, another tab), so an old text is never typed
 * over a newer one. Each change is handed to `queueEdit`.
 */
export function useNoteForm({
  draft,
  saveState,
  queueEdit,
}: {
  draft: EditableNote
  saveState: SaveState
  queueEdit: (edit: NoteEdit) => void
}) {
  const [typed, setTyped] = useState(NOTHING_TYPED)
  const isCaughtUp =
    saveState.kind === 'saved' && draft.savedAt >= (saveState.savedAt ?? 0)
  if (isCaughtUp && typed !== NOTHING_TYPED) {
    setTyped(NOTHING_TYPED)
  }
  return {
    fields: { ...draft.fields, ...typed.fields },
    content: { ...draft.content, ...typed.content },
    editFields: (edit: Partial<NoteFields>) => {
      setTyped((current) => ({
        ...current,
        fields: { ...current.fields, ...edit },
      }))
      queueEdit({ fields: edit })
    },
    editContent: (edit: Partial<NoteContent>) => {
      setTyped((current) => ({
        ...current,
        content: { ...current.content, ...edit },
      }))
      queueEdit({ content: edit })
    },
  }
}

export type NoteForm = ReturnType<typeof useNoteForm>
