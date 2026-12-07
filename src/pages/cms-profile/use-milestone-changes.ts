import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import {
  toFaceNumberOfPosition,
  toFaceReassignments,
} from '../../entities/milestone/to-face-reassignments'
import type { MilestoneRow } from '../../entities/percorso/percorso-query-options'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'

const MILESTONES_COPY = CMS_PERCORSO_MESSAGES.milestones

/** A key for a new step: the anchor kind of keys the store accepts. */
function toNewMilestoneKey() {
  return `tappa-${crypto.randomUUID().slice(0, 8)}`
}

/**
 * The changes the list of steps makes: a keyboard move (the two steps swap
 * faces) and "add". `onMoveStart` runs when a move starts (the open editor
 * closes) and `onAdded` with the new step's key.
 */
export function useMilestoneChanges({
  onMoveStart,
  onAdded,
}: {
  onMoveStart: () => void
  onAdded: (key: string) => void
}) {
  const saveDraft = useMutation(api.content.saveDraft)
  const [announcement, setAnnouncement] = useState('')
  const [failure, setFailure] = useState<string | null>(null)

  const moveMilestone = async (
    list: readonly MilestoneRow[],
    rowIndex: number,
    step: -1 | 1,
  ) => {
    const reassignments = toFaceReassignments(list, rowIndex, step)
    const moved = list[rowIndex]
    const target = reassignments.find(({ key }) => key === moved?.key)
    if (moved === undefined || target === undefined) {
      return
    }
    setFailure(null)
    // The open editor holds the old face: close it, the list is the truth.
    onMoveStart()
    const savedKeys: string[] = []
    try {
      for (const { key, faceNumber } of reassignments) {
        await saveDraft({
          edit: { collection: 'milestone', key, fields: { faceNumber } },
        })
        savedKeys.push(key)
      }
      setAnnouncement(
        MILESTONES_COPY.moved(
          moved.title === '' ? MILESTONES_COPY.untitled : moved.title,
          String(target.faceNumber),
        ),
      )
    } catch {
      // Two steps must never share a face: put back what was already saved.
      await restoreFaces(list.filter((row) => savedKeys.includes(row.key)))
      setFailure(MILESTONES_COPY.reorderFailed)
    }
  }

  const restoreFaces = async (previous: readonly MilestoneRow[]) => {
    for (const { key, faceNumber } of previous) {
      try {
        await saveDraft({
          edit: { collection: 'milestone', key, fields: { faceNumber } },
        })
      } catch {
        // The list shows the faces as they are, so the owner can see it.
      }
    }
  }

  const addMilestone = async (count: number) => {
    setFailure(null)
    const key = toNewMilestoneKey()
    try {
      await saveDraft({
        edit: {
          collection: 'milestone',
          key,
          fields: { faceNumber: toFaceNumberOfPosition(count) },
        },
      })
      onAdded(key)
    } catch {
      setFailure(MILESTONES_COPY.addFailed)
    }
  }

  return { announcement, failure, moveMilestone, addMilestone }
}
