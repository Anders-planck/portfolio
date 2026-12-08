import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import {
  toFreeFaceNumber,
  toSwapNeighbour,
} from '../../entities/milestone/to-face-swap'
import type { MilestoneRow } from '../../entities/percorso/percorso-query-options'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'

const MILESTONES_COPY = CMS_PERCORSO_MESSAGES.milestones

/** A key for a new step: the anchor kind of keys the store accepts. */
function toNewMilestoneKey() {
  return `tappa-${crypto.randomUUID().slice(0, 8)}`
}

/** The two steps a swap changed, at the revisions publish checks. */
export interface SwappedPair {
  documents: { collection: 'milestone'; key: string; revision: number }[]
}

function toName(row: MilestoneRow) {
  return row.title === '' ? MILESTONES_COPY.untitled : row.title
}

/**
 * The changes the list of steps makes: a keyboard move, which swaps the
 * face numbers of the step and its neighbour in one server call (never two
 * saves), and "add". `onMoveStart` runs with the two keys when a move
 * starts (an open editor of either step closes); `onAdded` with the new
 * step's key. After a swap `swapped` holds the pair to publish together.
 */
export function useMilestoneChanges({
  onMoveStart,
  onAdded,
}: {
  onMoveStart: (keys: readonly string[]) => void
  onAdded: (key: string) => void
}) {
  const saveDraft = useMutation(api.content.saveDraft)
  const swapFaces = useMutation(api.percorso.swapFaces)
  const [announcement, setAnnouncement] = useState('')
  const [failure, setFailure] = useState<string | null>(null)
  const [swapped, setSwapped] = useState<SwappedPair | null>(null)

  const moveMilestone = async (
    list: readonly MilestoneRow[],
    rowIndex: number,
    step: -1 | 1,
  ) => {
    const moved = list[rowIndex]
    const neighbour = toSwapNeighbour(list, rowIndex, step)
    if (moved === undefined || neighbour === null) {
      return
    }
    setFailure(null)
    onMoveStart([moved.key, neighbour.key])
    try {
      const outcome = await swapFaces({
        first: { key: moved.key, revision: moved.revision },
        second: { key: neighbour.key, revision: neighbour.revision },
      })
      if (outcome.kind !== 'swapped') {
        setFailure(
          outcome.kind === 'stale'
            ? MILESTONES_COPY.reorderStale
            : MILESTONES_COPY.reorderFailed,
        )
        return
      }
      setSwapped({
        documents: [outcome.first, outcome.second].map((reviewed) => ({
          collection: 'milestone' as const,
          ...reviewed,
        })),
      })
      setAnnouncement(
        MILESTONES_COPY.moved(
          toName(moved),
          String(neighbour.faceNumber),
          toName(neighbour),
        ),
      )
    } catch {
      setFailure(MILESTONES_COPY.reorderFailed)
    }
  }

  const addMilestone = async (list: readonly MilestoneRow[]) => {
    setFailure(null)
    const key = toNewMilestoneKey()
    try {
      await saveDraft({
        edit: {
          collection: 'milestone',
          key,
          fields: { faceNumber: toFreeFaceNumber(list) },
        },
      })
      onAdded(key)
    } catch {
      setFailure(MILESTONES_COPY.addFailed)
    }
  }

  return { announcement, failure, swapped, moveMilestone, addMilestone }
}
