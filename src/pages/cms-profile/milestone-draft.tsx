import { useCallback, useEffect, useRef } from 'react'

import { FieldErrorScope } from '../../entities/draft/entry-errors'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { isSavedDraftUsable } from '../../entities/draft/use-draft-autosave'
import {
  type EditableMilestoneDraft,
  type MilestoneEdit,
  toDraftEditFromMilestoneEdit,
} from '../../entities/milestone/milestone-draft'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
import type { KeptTexts } from '../../features/milestone-editor/lines-input'
import {
  MilestoneEditor,
  type MissingNames,
} from '../../features/milestone-editor/milestone-editor'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { type SaveReport, useReportSave } from './use-reported-save'

interface MilestoneFormProps {
  milestoneKey: string
  locale: Locale
  limits: PercorsoEditorLimits
  report: SaveReport
  onTitleChange: (title: string) => void
  keptTexts: KeptTexts['store']
  /** A save that failed after the panel had left this step. */
  onSaveLost: (milestoneKey: string) => void
  missing?: MissingNames
}

/** The open step's draft in one language: on the way, unread, or its fields. */
export function MilestoneDraft({
  draft,
  ...form
}: MilestoneFormProps & {
  draft: { data: EditableMilestoneDraft | undefined; isError: boolean }
}) {
  if (draft.data === undefined && draft.isError) {
    return (
      <CmsNotice tone="err">
        {CMS_PERCORSO_MESSAGES.editor.errorTitle}
      </CmsNotice>
    )
  }
  if (draft.data === undefined) {
    return <CmsLoading />
  }
  // Keyed by locale: each locale opens with its own saved values. Its status
  // speaks only of the step's fields, not of the Profile's.
  return (
    <FieldErrorScope value="milestone">
      <MilestoneForm key={form.locale} {...form} draft={draft.data} />
    </FieldErrorScope>
  )
}

/** The fields of one step in one language, saved as the owner types. */
function MilestoneForm({
  milestoneKey,
  draft,
  locale,
  limits,
  report,
  onTitleChange,
  keptTexts,
  onSaveLost,
  missing,
}: MilestoneFormProps & { draft: EditableMilestoneDraft }) {
  const isGone = useRef(false)
  useEffect(() => {
    isGone.current = false
    return () => {
      isGone.current = true
    }
  }, [])
  const onError = useCallback(() => {
    if (isGone.current) {
      onSaveLost(milestoneKey)
    }
  }, [milestoneKey, onSaveLost])
  const toDraftEdit = useCallback(
    (edit: MilestoneEdit, editLocale: Locale) =>
      toDraftEditFromMilestoneEdit(milestoneKey, edit, editLocale),
    [milestoneKey],
  )
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEdit,
    onError,
  )
  useReportSave(report, saveState, retry)

  return (
    <MilestoneEditor
      milestoneKey={milestoneKey}
      initialFields={draft.fields}
      initialContent={draft.content}
      limits={limits}
      onEdit={queueEdit}
      onTitleChange={onTitleChange}
      isSaved={isSavedDraftUsable(saveState)}
      keptTexts={{ store: keptTexts, id: `${milestoneKey}:${locale}` }}
      missing={missing}
    />
  )
}
