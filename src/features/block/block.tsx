import { Stack } from '@astryxdesign/core/Stack'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import { type KeyboardEvent, useId } from 'react'

import { useMessages } from '../../shared/i18n/use-messages'
import type { BlockFaces } from './block-face'
import type { BlockPose } from './block-pose'
import { type BlockSettings, DEFAULT_BLOCK_SETTINGS } from './block-settings'
import { BlockShape } from './block-shape'
import { toTurnStepFromKey } from './to-turn-step-from-key'
import { toTurnStepToFace } from './to-turn-step-to-face'
import { useBlockDrive } from './use-block-drive'

const PERSPECTIVE_CLASSES: Record<BlockSettings['perspective'], string> = {
  normal: 'perspective-normal',
  midrange: 'perspective-midrange',
  distant: 'perspective-distant',
}

/**
 * The Block. Given `readScrollPose` it moves (immersive layout): scroll
 * turns it, it leans toward the pointer, a drag turns it and snaps it to a
 * face, and its faces are buttons that turn to the front when pressed
 * (resolution 4; ← → Home End on a face turn it too); the face at the front
 * is `aria-current`. Without it, it stands still at its rest pose as a
 * decorative picture (linear layout, ADR 0008). Both render the same box,
 * so the switch moves nothing. `settings` are the scene's (cms-scena).
 */
export function Block({
  faces,
  readScrollPose,
  settings = DEFAULT_BLOCK_SETTINGS,
  cursorLabel,
}: {
  faces: BlockFaces
  readScrollPose?: (() => BlockPose) | undefined
  settings?: BlockSettings
  /** What the cursor ring says over the Block; the site's own word if not given. */
  cursorLabel?: string
}) {
  const { immersive } = useMessages()
  const hintId = useId()
  const { dragAreaRef, blockRef, frontFaceIndex, turnByFaces } = useBlockDrive(
    readScrollPose,
    settings,
  )
  const isDriven = readScrollPose !== undefined

  const turnFromKeyboard = (event: KeyboardEvent) => {
    const step = toTurnStepFromKey(event, frontFaceIndex)
    if (step !== undefined) {
      event.preventDefault()
      turnByFaces(step)
    }
  }
  const groupProps = {
    role: 'group',
    'aria-label': immersive.blockLabel,
    'aria-describedby': hintId,
    ...(settings.drag.isEnabled && {
      'data-cursor': cursorLabel ?? immersive.blockCursorLabel,
    }),
  }

  return (
    <>
      <Stack
        ref={dragAreaRef}
        {...(isDriven ? groupProps : { 'aria-hidden': true })}
        align="center"
        padding={4}
        className={`touch-pan-y select-none ${PERSPECTIVE_CLASSES[settings.perspective]} data-cursor:cursor-grab`}
      >
        <BlockShape
          faces={faces}
          size={settings.size}
          tiltDeg={settings.tiltDeg}
          blockRef={blockRef}
          facePress={
            isDriven
              ? {
                  frontFaceIndex,
                  onFacePress: (faceIndex) => {
                    turnByFaces(toTurnStepToFace(frontFaceIndex, faceIndex))
                  },
                  onFaceKeyDown: turnFromKeyboard,
                }
              : undefined
          }
        />
      </Stack>
      {isDriven && (
        <VisuallyHidden id={hintId}>
          {immersive.blockKeyboardHint}
        </VisuallyHidden>
      )}
    </>
  )
}
