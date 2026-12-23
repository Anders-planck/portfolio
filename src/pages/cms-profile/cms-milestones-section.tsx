import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { toSwapNeighbour } from '../../entities/milestone/to-face-swap'
import {
  milestoneListQueryOptions,
  percorsoEditorLimitsQueryOptions,
} from '../../entities/percorso/percorso-query-options'
import { toDocumentsSignature } from '../../entities/release/use-publish-drafts'
import { MilestoneList } from '../../features/milestone-editor/milestone-list'
import { PublishDraftsButton } from '../../features/publish-draft/publish-drafts-button'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { MilestoneWorkspace } from './milestone-workspace'
import { useMilestoneChanges } from './use-milestone-changes'
import type { SaveReport } from './use-reported-save'

const COPY = CMS_PERCORSO_MESSAGES.milestones

function toUnreadNotice(isListUnread: boolean, areLimitsUnread: boolean) {
  if (isListUnread) {
    return COPY.errorTitle
  }
  return areLimitsUnread ? COPY.limitsErrorTitle : null
}

/**
 * Percorso in the Profile page: its header and its steps in face order, with
 * "add", the editor of the open step, and the pair a face swap leaves to
 * publish.
 */
export function CmsMilestonesSection({
  headerRow,
  openKey,
  onOpenChange,
  changedKeys,
  isStepSaved,
  report,
}: {
  headerRow: ReactNode
  openKey: string | null
  onOpenChange: (key: string | null) => void
  changedKeys: ReadonlySet<string>
  /** False while the open step has an edit not saved yet. */
  isStepSaved: boolean
  report: SaveReport
}) {
  const rows = useQuery(milestoneListQueryOptions())
  const limits = useQuery(percorsoEditorLimitsQueryOptions())
  const { announcement, failure, swapped, moveMilestone, addMilestone } =
    useMilestoneChanges({
      // Only an editor of one of the two swapped steps closes.
      onMoveStart: (keys) => {
        if (openKey !== null && keys.includes(openKey)) {
          onOpenChange(null)
        }
      },
      onAdded: onOpenChange,
    })

  const unread = toUnreadNotice(rows.isError, limits.isError)
  if (unread !== null) {
    return <CmsNotice tone="err">{unread}</CmsNotice>
  }
  if (rows.data === undefined || limits.data === undefined) {
    return <CmsLoading />
  }
  const openIndex = rows.data.findIndex((row) => row.key === openKey)
  const open = rows.data[openIndex]
  const toSwap = (step: -1 | 1) =>
    isStepSaved && toSwapNeighbour(rows.data, openIndex, step) !== null
      ? () => {
          void moveMilestone(rows.data, openIndex, step)
        }
      : undefined
  const openName =
    open === undefined || open.title === '' ? COPY.untitled : open.title

  return (
    <>
      {failure !== null && <CmsNotice tone="err">{failure}</CmsNotice>}
      <MilestoneList
        rows={rows.data}
        headerRow={headerRow}
        selectedKey={openKey}
        changedKeys={changedKeys}
        canAdd={rows.data.length < limits.data.maxMilestones}
        announcement={announcement}
        onSelect={onOpenChange}
        onAdd={() => {
          void addMilestone(rows.data)
        }}
      />
      {swapped !== null && (
        <CmsNotice
          isTopAligned
          action={
            <PublishDraftsButton
              // A new swap is a new pair: its own request and outcome.
              key={toDocumentsSignature(swapped.documents)}
              documents={swapped.documents}
              label={COPY.pair.action}
            />
          }
        >
          {COPY.pair.title}
        </CmsNotice>
      )}
      {openKey !== null && (
        <MilestoneWorkspace
          key={openKey}
          milestoneKey={openKey}
          name={open?.title ?? ''}
          faceNumber={open?.faceNumber}
          hasDraftChange={changedKeys.has(openKey)}
          limits={limits.data}
          swaps={{ name: openName, up: toSwap(-1), down: toSwap(1) }}
          report={report}
          onClose={() => {
            onOpenChange(null)
          }}
        />
      )}
    </>
  )
}
