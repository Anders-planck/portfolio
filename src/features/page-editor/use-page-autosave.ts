import { useMutation } from 'convex/react'
import { useCallback } from 'react'

import { api } from '../../../convex/_generated/api'
import { mergeDraftEdits } from '../../entities/draft/merge-draft-edits'
import { useDraftAutosave } from '../../entities/draft/use-draft-autosave'
import {
  type PageContent,
  type PageEdit,
  type PageFields,
  toDraftEditFromPageEdit,
} from '../../entities/page/page-draft'
import type { Locale } from '../../shared/i18n/locale'

/** Autosaves edits of Home's chapters in `locale` through `content.saveDraft`. */
export function usePageAutosave(locale: Locale, lastSavedAt: number | null) {
  const saveDraft = useMutation(api.content.saveDraft)
  const saveEdit = useCallback(
    (edit: PageEdit) =>
      saveDraft({ edit: toDraftEditFromPageEdit(edit, locale) }),
    [locale, saveDraft],
  )
  return useDraftAutosave({
    saveEdit,
    mergeEdits: mergeDraftEdits<PageFields, PageContent>,
    lastSavedAt,
  })
}
