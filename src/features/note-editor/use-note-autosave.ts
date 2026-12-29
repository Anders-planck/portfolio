import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useCallback, useMemo, useRef } from 'react'

import { api } from '../../../convex/_generated/api'
import { mergeDraftEdits } from '../../entities/draft/merge-draft-edits'
import {
  type SaveState,
  useDraftAutosave,
} from '../../entities/draft/use-draft-autosave'
import {
  type NoteContent,
  type NoteEdit,
  type NoteFields,
  toDraftEditFromNoteEdit,
} from '../../entities/note/note-draft'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import type { Locale } from '../../shared/i18n/locale'

const CONFLICT_COPY = CMS_NOTE_MESSAGES.editor.conflict

/** A text another tab saved over the one this tab was typing on. */
export type NoteConflict = FunctionReturnType<
  typeof api.notes.saveDraft
>['conflicts'][number]

type SeenTexts = Partial<NoteContent>

/** The edit without the texts that wait for the owner's choice. */
function toEditWithoutPaused(
  edit: NoteEdit,
  conflicts: readonly NoteConflict[],
): NoteEdit {
  if (edit.content === undefined) {
    return edit
  }
  const content = Object.fromEntries(
    Object.entries(edit.content).filter(([field]) =>
      conflicts.every((conflict) => conflict.field !== field),
    ),
  )
  const { fields } = edit
  return {
    ...(fields === undefined ? {} : { fields }),
    ...(Object.keys(content).length === 0 ? {} : { content }),
  }
}

/** What the tab last knew the server held, for the texts it sends. */
function pickSeen(seen: SeenTexts, edit: NoteEdit): SeenTexts {
  return Object.fromEntries(
    Object.keys(edit.content ?? {}).flatMap((field) => {
      const text = seen[field as keyof NoteContent]
      return text === undefined ? [] : [[field, text]]
    }),
  )
}

/** A failed save, or no network, says more than a pause. */
function isOverPause(saveState: SaveState) {
  return saveState.kind === 'failed' || saveState.kind === 'offline'
}

/**
 * A text in conflict, with what this tab typed in it since. While the editor
 * is mounted the form holds the same text; `mine` is kept for the remount
 * after a visit to another locale, when it is the only copy.
 */
export type PausedNoteText = NoteConflict & { mine: string }

/** The paused texts after a save: its conflicts replace those of their field. */
function addConflicts(
  paused: readonly PausedNoteText[],
  conflicts: readonly NoteConflict[],
  edit: NoteEdit,
): PausedNoteText[] {
  return [
    ...paused.filter(({ field }) =>
      conflicts.every((conflict) => conflict.field !== field),
    ),
    ...conflicts.map((conflict) => ({
      ...conflict,
      mine: edit.content?.[conflict.field] ?? '',
    })),
  ]
}

/** The paused texts with what `edit` typed in them; null if it typed none. */
function toPausedTextsWithTyped(
  paused: readonly PausedNoteText[],
  edit: NoteEdit,
): PausedNoteText[] | null {
  if (paused.every(({ field }) => edit.content?.[field] === undefined)) {
    return null
  }
  return paused.map((text) => ({
    ...text,
    mine: edit.content?.[text.field] ?? text.mine,
  }))
}

/**
 * The paused texts as a ref, which a save under way reads a render before the
 * props would reach it. Written only through `change`, so it and the owner's
 * state agree.
 */
function usePausedTexts({
  texts,
  onChange,
}: {
  texts: readonly PausedNoteText[]
  onChange: (texts: readonly PausedNoteText[]) => void
}) {
  const current = useRef(texts)
  const change = useCallback(
    (next: readonly PausedNoteText[]) => {
      current.current = next
      onChange(next)
    },
    [onChange],
  )
  return { current, change }
}

/**
 * Autosaves edits of note `noteKey` in `locale` through `notes.saveDraft`.
 * A text queued with the saved value it was typed over is checked by the
 * server: one changed in another tab comes back as a conflict, and its
 * saves wait until `resolveConflict`; the other fields keep saving. The
 * paused texts are held by `paused`, above the editor, so a visit to
 * another locale does not drop them.
 */
export function useNoteAutosave(
  noteKey: string,
  locale: Locale,
  lastSavedAt: number,
  paused: Parameters<typeof usePausedTexts>[0],
) {
  const saveDraft = useMutation(api.notes.saveDraft)
  const seen = useRef<SeenTexts>({})
  const { current: pausedTexts, change: changePaused } = usePausedTexts(paused)

  const saveEdit = useCallback(
    async (queued: NoteEdit) => {
      const edit = toEditWithoutPaused(queued, pausedTexts.current)
      const sentSeen = pickSeen(seen.current, edit)
      const saved = await saveDraft(
        toDraftEditFromNoteEdit(noteKey, edit, locale, sentSeen),
      )
      const isConflicting = (field: string) =>
        saved.conflicts.some((conflict) => conflict.field === field)
      const written = Object.entries(edit.content ?? {}).filter(
        ([field]) => field in sentSeen && !isConflicting(field),
      )
      seen.current = { ...seen.current, ...Object.fromEntries(written) }
      if (saved.conflicts.length > 0) {
        changePaused(addConflicts(pausedTexts.current, saved.conflicts, edit))
      }
      return saved
    },
    [noteKey, locale, saveDraft, pausedTexts, changePaused],
  )
  const autosave = useDraftAutosave({
    saveEdit,
    mergeEdits: mergeDraftEdits<NoteFields, NoteContent>,
    lastSavedAt,
    // A text waiting for the owner's choice is not saved: leaving drops it.
    isHeldBack: () => pausedTexts.current.length > 0,
  })
  const { queueEdit: queueDraftEdit } = autosave

  const queueEdit = useCallback(
    (edit: NoteEdit, typedOver: SeenTexts = {}) => {
      seen.current = { ...seen.current, ...typedOver }
      const typed = toPausedTextsWithTyped(pausedTexts.current, edit)
      if (typed !== null) {
        changePaused(typed)
      }
      queueDraftEdit(edit)
    },
    [queueDraftEdit, pausedTexts, changePaused],
  )
  const firstPaused = paused.texts[0]
  const saveState = useMemo<SaveState>(
    () =>
      firstPaused === undefined || isOverPause(autosave.saveState)
        ? autosave.saveState
        : { kind: 'paused', noun: CONFLICT_COPY.nouns[firstPaused.field] },
    [firstPaused, autosave.saveState],
  )
  return {
    saveState,
    queueEdit,
    retry: autosave.retry,
    /** The texts are saved again, over the other tab's. */
    resolveConflict: (field: NoteConflict['field']) => {
      const conflict = pausedTexts.current.find(
        (entry) => entry.field === field,
      )
      if (conflict !== undefined) {
        seen.current = { ...seen.current, [field]: conflict.text }
      }
      changePaused(pausedTexts.current.filter((entry) => entry !== conflict))
    },
  }
}
