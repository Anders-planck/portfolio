import { Button } from '@astryxdesign/core/Button'

import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { formatCmsTime } from '../../shared/i18n/format-cms-time'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import type { NoteConflict } from './use-note-autosave'

const COPY = CMS_NOTE_MESSAGES.editor.conflict

/**
 * Under a text another tab changed (NotaConflitto): what it says there, and
 * the owner's choice between the two.
 */
export function NoteConflictNotice({
  conflict,
  onKeepMine,
  onTakeTheirs,
}: {
  conflict: NoteConflict
  onKeepMine: () => void
  onTakeTheirs: () => void
}) {
  return (
    <CmsNotice
      isTopAligned
      isActionWrapping
      lead={COPY.changed[conflict.field](formatCmsTime(conflict.changedAt))}
      action={
        <>
          <Button
            size="sm"
            className="bg-surface text-on-warning-muted"
            label={COPY.keepMine}
            onClick={onKeepMine}
          />
          <Button
            size="sm"
            className="bg-surface text-on-warning-muted"
            label={COPY.takeTheirs}
            onClick={onTakeTheirs}
          />
        </>
      }
    >
      {COPY.theirs(conflict.text)}
    </CmsNotice>
  )
}
