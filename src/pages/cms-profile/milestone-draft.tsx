import { useCallback } from 'react'

import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import {
  type EditableMilestoneDraft,
  type MilestoneEdit,
  toDraftEditFromMilestoneEdit,
} from '../../entities/milestone/milestone-draft'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
import { MilestoneEditor } from '../../features/milestone-editor/milestone-editor'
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
}

/** The open step's draft in one language: on the way, unread, or its fields. */
export function MilestoneDraft({
  draft,
  ...form
}: MilestoneFormProps & {
  draft: { data: EditableMilestoneDraft | undefined; isError: boolean }
}) {
  if (draft.isError) {
    return (
      <CmsNotice tone="err">
        {CMS_PERCORSO_MESSAGES.editor.errorTitle}
      </CmsNotice>
    )
  }
  if (draft.data === undefined) {
    return <CmsLoading />
  }
  // Keyed by locale: each locale opens with its own saved values.
  return <MilestoneForm key={form.locale} {...form} draft={draft.data} />
}

/** The fields of one step in one language, saved as the owner types. */
function MilestoneForm({
  milestoneKey,
  draft,
  locale,
  limits,
  report,
  onTitleChange,
}: MilestoneFormProps & { draft: EditableMilestoneDraft }) {
  const toDraftEdit = useCallback(
    (edit: MilestoneEdit, editLocale: Locale) =>
      toDraftEditFromMilestoneEdit(milestoneKey, edit, editLocale),
    [milestoneKey],
  )
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEdit,
  )
  useReportSave(report, saveState, retry)

  return (
    <MilestoneEditor
      initialFields={draft.fields}
      initialContent={draft.content}
      limits={limits}
      onEdit={queueEdit}
      onTitleChange={onTitleChange}
    />
  )
}
