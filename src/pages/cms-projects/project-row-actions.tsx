import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import type { ProjectRow } from '../../entities/project/project-draft'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/** What went wrong with the last action, to say next to the buttons. */
type Problem = 'reorder' | 'hide' | 'remove' | 'live' | 'linked' | null

const PROBLEM_TEXT = {
  reorder: LIST_COPY.reorderFailed,
  hide: LIST_COPY.hideFailed,
  remove: LIST_COPY.removeFailed,
  live: LIST_COPY.removeLive,
  linked: LIST_COPY.removeLinked,
} as const

function RemoveDialog({
  title,
  isOpen,
  onOpenChange,
  onRemove,
}: {
  title: string
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onRemove: () => Promise<void>
}) {
  return (
    <AlertDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={LIST_COPY.removeConfirmTitle(title)}
      description={LIST_COPY.removeConfirmDescription}
      actionLabel={LIST_COPY.removeConfirm}
      cancelLabel={LIST_COPY.removeCancel}
      onAction={onRemove}
    />
  )
}

/**
 * What the owner does to one project in the list: move it up or down (the
 * keyboard reorder of resolution 18), hide or show it, delete it after a
 * confirmation. Reorder is off while a filter hides some rows, since the
 * order is the whole list's. Moving and hiding change the draft; "Pubblica
 * le modifiche" puts them live.
 */
export function ProjectRowActions({
  row,
  rows,
  isReorderEnabled,
}: {
  row: ProjectRow
  rows: readonly ProjectRow[]
  isReorderEnabled: boolean
}) {
  const moveProject = useMutation(api.projects.moveProject)
  const saveDraft = useMutation(api.content.saveDraft)
  const deleteProject = useMutation(api.projects.deleteProject)
  const [problem, setProblem] = useState<Problem>(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const rowIndex = rows.findIndex((entry) => entry.key === row.key)
  const title = row.title === '' ? LIST_COPY.untitled : row.title

  const move = async (step: -1 | 1) => {
    setProblem(null)
    try {
      const outcome = await moveProject({
        key: row.key,
        direction: step === -1 ? 'up' : 'down',
      })
      setProblem(outcome.kind === 'not-found' ? 'reorder' : null)
    } catch {
      setProblem('reorder')
    }
  }
  const toggleHidden = async () => {
    setProblem(null)
    try {
      await saveDraft({
        edit: {
          collection: 'project',
          key: row.key,
          fields: { isHidden: !row.isHidden },
        },
      })
    } catch {
      setProblem('hide')
    }
  }
  const remove = async () => {
    setProblem(null)
    try {
      const outcome = await deleteProject({ key: row.key })
      setProblem(
        outcome.kind === 'live' || outcome.kind === 'linked'
          ? outcome.kind
          : null,
      )
    } catch {
      setProblem('remove')
    }
    setIsConfirming(false)
  }

  return (
    <VStack gap={2}>
      <HStack gap={1} wrap="wrap">
        <Button
          size="sm"
          label={LIST_COPY.moveUp(title)}
          isDisabled={!isReorderEnabled || rowIndex <= 0}
          clickAction={() => move(-1)}
        />
        <Button
          size="sm"
          label={LIST_COPY.moveDown(title)}
          isDisabled={!isReorderEnabled || rowIndex >= rows.length - 1}
          clickAction={() => move(1)}
        />
        <Button
          size="sm"
          label={row.isHidden ? LIST_COPY.show(title) : LIST_COPY.hide(title)}
          clickAction={toggleHidden}
        />
        <Button
          size="sm"
          variant="destructive"
          label={LIST_COPY.remove(title)}
          onClick={() => {
            setIsConfirming(true)
          }}
        />
      </HStack>
      {problem !== null && (
        <Text type="supporting" role="alert">
          {PROBLEM_TEXT[problem]}
        </Text>
      )}
      <RemoveDialog
        title={title}
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        onRemove={remove}
      />
    </VStack>
  )
}
