import { Stack } from '@astryxdesign/core/Stack'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import { type KeyboardEvent, type RefObject, useId } from 'react'

import { useMessages } from '../../shared/i18n/use-messages'
import type { BlockFaces, BlockSlab } from './block-face'
import { type BlockSettings, DEFAULT_BLOCK_SETTINGS } from './block-settings'
import { BlockShape } from './block-shape'
import { toTurnStepFromKey } from './to-turn-step-from-key'
import { toTurnStepToFace } from './to-turn-step-to-face'
import { type BlockScene, useBlockDrive } from './use-block-drive'

/** What the cursor ring says over the Block, when it can be dragged. */
function toDragCursorLabel(
  isDragEnabled: boolean,
  label: string,
): string | undefined {
  return isDragEnabled ? label : undefined
}

/** The cursor words over the Block: those given, else the site's own. */
function toCursorWords(
  own: { blockCursorLabel: string; slabCursorLabel: string },
  given: {
    cursorLabel: string | undefined
    openLabel: string | undefined
  },
) {
  return {
    drag: given.cursorLabel ?? own.blockCursorLabel,
    open: given.openLabel ?? own.slabCursorLabel,
  }
}

/** The Block's group, which says what dragging it does while it can be. */
function toGroupProps({
  label,
  hintId,
  dragLabel,
}: {
  label: string
  hintId: string
  dragLabel: string | undefined
}) {
  return {
    role: 'group',
    'aria-label': label,
    'aria-describedby': hintId,
    ...(dragLabel !== undefined && { 'data-cursor': dragLabel }),
  }
}

/** The chapter's face is ringed only while it is the one at the front. */
function toRingedFaceIndex(chapter: number | undefined, front: number) {
  return chapter === front ? chapter : undefined
}

/** The room around the Block that also takes a drag. */
function toHitAreaClasses(isGallery: boolean, isBareWhenLinear: boolean) {
  if (isGallery) {
    return 'p-0'
  }
  return isBareWhenLinear ? 'immersive:px-20 immersive:pt-12' : 'px-20 pt-12'
}

interface BlockProps {
  /** The face that stands for the chapter being read, ringed at the front. */
  chapterFaceIndex?: number | undefined
  /** No room around the Block where the layout is linear (mockup HomeMobile). */
  isBareWhenLinear?: boolean
  faces: BlockFaces
  slabs?: readonly BlockSlab[]
  scene?: BlockScene | undefined
  stageRef: RefObject<HTMLElement | null>
  settings?: BlockSettings
  /** What the cursor ring says over the Block; the site's own word if not given. */
  cursorLabel?: string
  /** What it says over a slab of the gallery; the site's own word if not given. */
  openLabel?: string
}

/**
 * The Block. Given a `scene` it moves (immersive layout): the scroll drives
 * it through the chapters' poses, it leans toward the pointer, a drag turns
 * it and snaps it to a face, its faces are buttons that turn to the front
 * when pressed (resolution 4; ← → Home End on a face turn it too) and the
 * face at the front is `aria-current`. In the gallery chapter its parts lay
 * out as the `slabs`, links to their projects. Without a scene it stands
 * still at its rest pose as a decorative picture (linear layout, ADR 0008).
 * Both render the same box, so the switch moves nothing. `stageRef` is the
 * element that carries the Block and what sits under it, which the drive
 * moves as a whole. `settings` are the scene's (cms-scena).
 */
export function Block({
  faces,
  slabs = [],
  scene,
  stageRef,
  settings = DEFAULT_BLOCK_SETTINGS,
  chapterFaceIndex,
  isBareWhenLinear = false,
  cursorLabel,
  openLabel,
}: BlockProps) {
  const { immersive } = useMessages()
  const hintId = useId()
  const words = toCursorWords(immersive, { cursorLabel, openLabel })
  const {
    dragAreaRef,
    blockRef,
    frontFaceIndex,
    arrangement,
    turnByFaces,
    hoverSlab,
    setFaceElement,
    setCapElement,
  } = useBlockDrive(scene, settings, stageRef)
  const isDriven = scene !== undefined
  const isGallery = isDriven && arrangement === 'gallery'

  const turnFromKeyboard = (event: KeyboardEvent) => {
    const step = toTurnStepFromKey(event, frontFaceIndex)
    if (step !== undefined) {
      event.preventDefault()
      turnByFaces(step)
    }
  }
  const groupProps = toGroupProps({
    label: immersive.blockLabel,
    hintId,
    dragLabel: settings.drag.isEnabled && !isGallery ? words.drag : undefined,
  })

  return (
    <>
      <Stack
        ref={dragAreaRef}
        {...(isDriven ? groupProps : { 'aria-hidden': true })}
        align="center"
        className={`touch-pan-y select-none transform-3d ${toHitAreaClasses(isGallery, isBareWhenLinear)} data-cursor:cursor-grab`}
      >
        <BlockShape
          faces={faces}
          size={settings.size}
          tiltDeg={settings.tiltDeg}
          blockRef={blockRef}
          openLabel={words.open}
          facePress={
            isDriven && !isGallery
              ? {
                  frontFaceIndex,
                  onFacePress: (faceIndex) => {
                    turnByFaces(toTurnStepToFace(frontFaceIndex, faceIndex))
                  },
                  onFaceKeyDown: turnFromKeyboard,
                  ringedFaceIndex: toRingedFaceIndex(
                    chapterFaceIndex,
                    frontFaceIndex,
                  ),
                  cursorLabel: toDragCursorLabel(
                    settings.drag.isEnabled,
                    words.drag,
                  ),
                }
              : undefined
          }
          driven={
            isDriven
              ? {
                  arrangement,
                  slabs,
                  setFaceElement,
                  setCapElement,
                  onSlabHover: hoverSlab,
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
