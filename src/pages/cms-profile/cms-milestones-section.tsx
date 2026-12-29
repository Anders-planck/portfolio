import { useQuery } from '@tanstack/react-query'
import { type ComponentProps, type ReactNode, useState } from 'react'

import { useHeldRelease } from '../../entities/draft/held-texts'
import { toSwapNeighbour } from '../../entities/milestone/to-face-swap'
import {
  milestoneListQueryOptions,
  type MilestoneRow,
  percorsoEditorLimitsQueryOptions,
} from '../../entities/percorso/percorso-query-options'
import { toDocumentsSignature } from '../../entities/release/use-publish-drafts'
import { MilestoneList } from '../../features/milestone-editor/milestone-list'
import { PublishDraftsButton } from '../../features/publish-draft/publish-drafts-button'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { type Removal, useRemoval } from '../../shared/ui/cms/use-removal'
import { MilestoneWorkspace } from './milestone-workspace'
import { RemoveMilestoneDialog } from './remove-milestone-dialog'
import { type SwappedPair, useMilestoneChanges } from './use-milestone-changes'
import type { SaveReport } from './use-reported-save'

const COPY = CMS_PERCORSO_MESSAGES.milestones

function toUnreadNotice(isListUnread: boolean, areLimitsUnread: boolean) {
  if (isListUnread) {
    return COPY.errorTitle
  }
  return areLimitsUnread ? COPY.limitsErrorTitle : null
}

/** Without the steps the header row stays: it does not depend on them. */
function UnreadSteps({
  problem,
  headerRow,
}: {
  problem: string | null
  headerRow: ReactNode
}) {
  if (problem === null) {
    return <CmsLoading />
  }
  return (
    <>
      <CmsNotice tone="err">{problem}</CmsNotice>
      <CmsList label={COPY.listLabel}>{headerRow}</CmsList>
    </>
  )
}

/** A move or add that failed, and a step left with its changes unsaved. */
function StepProblems({
  failure,
  lost,
}: {
  failure: string | null
  lost: { title: string } | undefined
}) {
  return (
    <>
      {failure !== null && <CmsNotice tone="err">{failure}</CmsNotice>}
      {lost !== undefined && (
        <CmsNotice tone="err">
          {COPY.saveLost(lost.title === '' ? COPY.untitled : lost.title)}
        </CmsNotice>
      )}
    </>
  )
}

/** Offers to publish together the two steps that swapped faces. */
function PublishPairNotice({ pair }: { pair: SwappedPair }) {
  return (
    <CmsNotice
      isTopAligned
      action={
        <PublishDraftsButton
          // A new pair of revisions is a new publish, with its own request.
          key={toDocumentsSignature(pair.documents)}
          documents={pair.documents}
          label={COPY.pair.action}
        />
      }
    >
      {COPY.pair.title}
    </CmsNotice>
  )
}

/** The delete confirmation of the open milestone, once its row is read. */
function RemoveOpenMilestone({
  milestone,
  name,
  removal,
}: {
  milestone: MilestoneRow | undefined
  name: string
  removal: Pick<Removal, 'removal' | 'cancel' | 'finish'>
}) {
  const releaseHeld = useHeldRelease()
  return (
    milestone !== undefined &&
    removal.removal === 'asking' && (
      <RemoveMilestoneDialog
        milestoneKey={milestone.key}
        // The title is one field, «Ruolo e azienda»; the board names the role.
        name={name.replace(/ · .*$/, '')}
        isLive={milestone.isLive}
        onClose={removal.cancel}
        onRemoved={() => {
          // Gone from the page: nothing held for it is left to correct.
          releaseHeld?.(`milestones.${milestone.key}.`)
          removal.finish()
        }}
      />
    )
  )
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
  const [keptTexts] = useState<
    ComponentProps<typeof MilestoneWorkspace>['keptTexts']
  >(() => new Map())
  const [lostKey, setLostKey] = useState<string | null>(null)
  const rows = useQuery(milestoneListQueryOptions())
  const limits = useQuery(percorsoEditorLimitsQueryOptions())
  const removal = useRemoval(() => {
    onOpenChange(null)
  })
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

  if (rows.data === undefined || limits.data === undefined) {
    return (
      <UnreadSteps
        problem={toUnreadNotice(rows.isError, limits.isError)}
        headerRow={headerRow}
      />
    )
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
      <StepProblems
        failure={failure}
        lost={rows.data.find(({ key }) => key === lostKey && key !== openKey)}
      />
      <MilestoneList
        rows={rows.data}
        headerRow={headerRow}
        selectedKey={removal.removal === null ? openKey : null}
        changedKeys={changedKeys}
        canAdd={rows.data.length < limits.data.maxMilestones}
        announcement={announcement}
        onSelect={(key) => {
          setLostKey((current) => (current === key ? null : current))
          removal.rememberRow()
          onOpenChange(key)
        }}
        onAdd={() => {
          void addMilestone(rows.data)
        }}
      />
      {swapped !== null && <PublishPairNotice pair={swapped} />}
      <RemoveOpenMilestone milestone={open} name={openName} removal={removal} />
      {/* Stays mounted under the confirmation, to remember its row. */}
      {openKey !== null && (
        <MilestoneWorkspace
          key={openKey}
          removal={removal}
          milestoneKey={openKey}
          name={open?.title ?? ''}
          faceNumber={open?.faceNumber}
          hasDraftChange={changedKeys.has(openKey)}
          limits={limits.data}
          swaps={{ name: openName, up: toSwap(-1), down: toSwap(1) }}
          report={report}
          keptTexts={keptTexts}
          onSaveLost={setLostKey}
          onClose={() => {
            onOpenChange(null)
          }}
        />
      )}
    </>
  )
}
