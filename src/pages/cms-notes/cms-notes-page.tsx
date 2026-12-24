import { Button } from '@astryxdesign/core/Button'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { VStack } from '@astryxdesign/core/Stack'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { formatNoteCount } from '../../entities/note/format-note-count'
import {
  type NoteRow,
  noteRowsQueryOptions,
} from '../../entities/note/note-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsEmpty, CmsLoading } from '../../shared/ui/cms/cms-states'
import { useRemoval } from '../../shared/ui/cms/use-removal'
import { NotePanel } from './note-panel'
import { NotesList, toRowTitle } from './notes-list'
import { RemoveNoteDialog } from './remove-note-dialog'
import {
  filterRowsByStatus,
  isStatusFilter,
  STATUS_FILTERS,
  type StatusFilter,
} from './status-filter'
import { useCreateNote } from './use-create-note'

const NOTES_COPY = CMS_MESSAGES.notes

/** The filters by status, the rows they leave, and the open one's panel. */
function FilteredNotes({ rows }: { rows: NoteRow[] }) {
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [openKey, setOpenKey] = useState<string | null>(null)
  const { removal, removeButton, rememberRow, ask, cancel, finish } =
    useRemoval(() => {
      setOpenKey(null)
    })
  const shown = filterRowsByStatus(rows, filter)
  const open = rows.find((row) => row.key === openKey)
  return (
    <>
      <VStack className="min-w-0 overflow-x-auto">
        <SegmentedControl
          label={NOTES_COPY.statusFilterLabel}
          // The track runs the whole row, as the board draws it.
          className="w-full"
          value={filter}
          onChange={(value) => {
            if (isStatusFilter(value)) {
              setFilter(value)
            }
          }}
        >
          {STATUS_FILTERS.map((status) => (
            <SegmentedControlItem
              key={status}
              value={status}
              label={NOTES_COPY.filterOption(
                NOTES_COPY.statusFilters[status],
                formatNoteCount(filterRowsByStatus(rows, status).length, 'it'),
              )}
            />
          ))}
        </SegmentedControl>
      </VStack>
      {shown.length === 0 ? (
        <CmsEmpty title={NOTES_COPY.emptyFilterTitle} />
      ) : (
        <NotesList
          rows={shown}
          openKey={removal === null ? openKey : null}
          onOpen={(key) => {
            rememberRow()
            setOpenKey(key)
          }}
        />
      )}
      {open !== undefined && removal === 'asking' && (
        <RemoveNoteDialog
          noteKey={open.key}
          title={toRowTitle(open)}
          isLive={open.publication.kind === 'published'}
          onClose={cancel}
          onRemoved={finish}
        />
      )}
      {/* Stays mounted under the confirmation, to remember its row. */}
      {open !== undefined && (
        <NotePanel
          row={open}
          isOpen={removal === null}
          removeRef={removeButton}
          onClose={() => {
            setOpenKey(null)
          }}
          onRemove={ask}
        />
      )}
    </>
  )
}

/** `/cms/note`: every note with where it stands, and "Nuova nota". */
export function CmsNotesPage() {
  const rows = useQuery(noteRowsQueryOptions())
  const { createAndOpen, problem } = useCreateNote()

  return (
    <>
      <CmsPageHeader
        title={NOTES_COPY.title}
        description={NOTES_COPY.description}
        actions={
          <Button
            variant="primary"
            icon={<CmsIcon name="plus" />}
            label={NOTES_COPY.create}
            clickAction={createAndOpen}
          />
        }
      />
      {problem !== null && (
        <CmsNotice tone="err">
          {problem === 'failed'
            ? NOTES_COPY.createFailed
            : NOTES_COPY.limitReached}
        </CmsNotice>
      )}
      {rows.isPending && <CmsLoading />}
      {rows.isError && (
        <CmsNotice tone="err">{NOTES_COPY.errorTitle}</CmsNotice>
      )}
      {rows.isSuccess && rows.data.length === 0 && (
        <CmsEmpty title={NOTES_COPY.emptyTitle} />
      )}
      {rows.isSuccess && rows.data.length > 0 && (
        <FilteredNotes rows={rows.data} />
      )}
    </>
  )
}
