import { useMutation } from 'convex/react'
import { useCallback } from 'react'

import { api } from '../../../convex/_generated/api'
import { mergeDraftEdits } from '../../entities/draft/merge-draft-edits'
import { useDraftAutosave } from '../../entities/draft/use-draft-autosave'
import {
  type SceneContent,
  type SceneEdit,
  type SceneFields,
  toDraftEditFromSceneEdit,
} from '../../entities/scene/scene-draft'
import type { Locale } from '../../shared/i18n/locale'

/** Autosaves edits of Home's scene in `locale` through `content.saveDraft`. */
export function useSceneAutosave(locale: Locale, lastSavedAt: number | null) {
  const saveDraft = useMutation(api.content.saveDraft)
  const saveEdit = useCallback(
    (edit: SceneEdit) =>
      saveDraft({ edit: toDraftEditFromSceneEdit(edit, locale) }),
    [locale, saveDraft],
  )
  return useDraftAutosave({
    saveEdit,
    mergeEdits: mergeDraftEdits<SceneFields, SceneContent>,
    lastSavedAt,
  })
}
