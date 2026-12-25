import { useMutation } from 'convex/react'
import type { FunctionArgs } from 'convex/server'
import { useCallback } from 'react'

import { api } from '../../../convex/_generated/api'
import type { Locale } from '../../shared/i18n/locale'
import { type DraftEdit, mergeDraftEdits } from './merge-draft-edits'
import { useDraftAutosave } from './use-draft-autosave'

type SaveDraftEdit = FunctionArgs<typeof api.content.saveDraft>['edit']

/**
 * Autosaves one content-store document edited in `locale` through
 * `content.saveDraft` (profile, page, scene). `toDraftEdit` names the
 * document and turns an editor's edit into the store's; it is a module
 * function, so it keeps its identity between renders.
 */
export function useContentDraftAutosave<Fields, Content>(
  locale: Locale,
  lastSavedAt: number | null,
  toDraftEdit: (
    edit: DraftEdit<Fields, Content>,
    locale: Locale,
  ) => SaveDraftEdit,
  onError?: () => void,
) {
  const saveDraft = useMutation(api.content.saveDraft)
  const saveEdit = useCallback(
    (edit: DraftEdit<Fields, Content>) =>
      saveDraft({ edit: toDraftEdit(edit, locale) }),
    [locale, saveDraft, toDraftEdit],
  )
  return useDraftAutosave({
    saveEdit,
    mergeEdits: mergeDraftEdits<Fields, Content>,
    lastSavedAt,
    onError,
    isHeldByFieldInError: false,
  })
}
