import { Button } from '@astryxdesign/core/Button'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import type { ComponentProps, RefObject } from 'react'

import { PublishBlockedNotice } from '../../entities/release/publish-blocked-notice'
import { useIsPublishing } from '../../entities/release/publish-in-flight'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'

const COPY = CMS_PERCORSO_MESSAGES.milestones

/** A move of the open step one place up or down; absent where it cannot go. */
export interface MilestoneSwaps {
  name: string
  up: (() => void) | undefined
  down: (() => void) | undefined
}

/**
 * Elimina, "Scambia faccia" (the two moves of the step) and publish, under
 * the blocks still there after a publish the checks stopped (ProfiloBloccato).
 */
export function MilestoneFooter({
  swaps,
  isSaved,
  revision,
  publish,
  blocks = [],
  removeRef,
  onRemove,
}: {
  swaps: MilestoneSwaps
  blocks?: ComponentProps<typeof PublishBlockedNotice>['blocks']
  isSaved: boolean
  revision: number | null
  publish: (revision: number) => Promise<unknown>
  removeRef?: RefObject<HTMLButtonElement | null> | undefined
  onRemove: () => void
}) {
  const isPublishing = useIsPublishing()
  const buttons = (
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
  if (blocks.length === 0) {
    return buttons
  }
  return (
    <VStack gap={2} className="flex-1">
      <PublishBlockedNotice blocks={blocks} />
      <HStack gap={2}>{buttons}</HStack>
    </VStack>
  )
}
