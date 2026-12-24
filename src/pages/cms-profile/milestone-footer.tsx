import { Button } from '@astryxdesign/core/Button'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import type { RefObject } from 'react'

import { useIsPublishing } from '../../entities/release/publish-in-flight'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'

const COPY = CMS_PERCORSO_MESSAGES.milestones

/** A move of the open step one place up or down; absent where it cannot go. */
export interface MilestoneSwaps {
  name: string
  up: (() => void) | undefined
  down: (() => void) | undefined
}

/** Elimina, "Scambia faccia" (the two moves of the step) and publish. */
export function MilestoneFooter({
  swaps,
  isSaved,
  revision,
  publish,
  removeRef,
  onRemove,
}: {
  swaps: MilestoneSwaps
  isSaved: boolean
  revision: number | null
  publish: (revision: number) => Promise<unknown>
  removeRef?: RefObject<HTMLButtonElement | null> | undefined
  onRemove: () => void
}) {
  const isPublishing = useIsPublishing()
  return (
    <>
      <Button
        ref={removeRef ?? null}
        size="lg"
        label={COPY.remove}
        aria-label={COPY.removeFor(swaps.name)}
        onClick={onRemove}
      />
      <DropdownMenu
        button={{ label: COPY.swap, size: 'lg', isDisabled: !isSaved }}
        hasChevron={false}
        placement="above"
        items={[
          {
            label: COPY.moveUp(swaps.name),
            isDisabled: swaps.up === undefined,
            onClick: () => swaps.up?.(),
          },
          {
            label: COPY.moveDown(swaps.name),
            isDisabled: swaps.down === undefined,
            onClick: () => swaps.down?.(),
          },
        ]}
      />
      <Button
        size="lg"
        variant="primary"
        className="flex-1"
        label={COPY.publish}
        isDisabled={!isSaved || revision === null || isPublishing}
        clickAction={async () => {
          if (revision !== null) {
            await publish(revision)
          }
        }}
      />
    </>
  )
}
