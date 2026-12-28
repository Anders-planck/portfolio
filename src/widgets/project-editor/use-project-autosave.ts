import { useMutation } from 'convex/react'
import { useCallback } from 'react'

import { api } from '../../../convex/_generated/api'
import { mergeDraftEdits } from '../../entities/draft/merge-draft-edits'
import { useDraftAutosave } from '../../entities/draft/use-draft-autosave'
import {
  type ProjectContent,
  type ProjectEdit,
  type ProjectFields,
  toDraftEditFromProjectEdit,
} from '../../entities/project/project-draft'
import type { Locale } from '../../shared/i18n/locale'

/**
 * Autosaves edits of project `projectKey` in `locale` through
 * `content.saveDraft`; `lastSavedAt` is when the draft was last saved
 * (null: never).
 */
export function useProjectAutosave(
  projectKey: string,
  locale: Locale,
  lastSavedAt: number | null,
) {
  const saveDraft = useMutation(api.content.saveDraft)
  const saveEdit = useCallback(
    (edit: ProjectEdit) =>
      saveDraft({ edit: toDraftEditFromProjectEdit(projectKey, edit, locale) }),
    [projectKey, locale, saveDraft],
  )
  return useDraftAutosave({
    saveEdit,
    mergeEdits: mergeDraftEdits<ProjectFields, ProjectContent>,
    lastSavedAt,
    // A field in error holds back only itself (decisioni 4g).
    isHeldByFieldInError: false,
  })
}
