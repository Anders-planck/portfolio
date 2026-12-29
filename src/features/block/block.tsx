import { Stack } from '@astryxdesign/core/Stack'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import { type RefObject, useId } from 'react'

import { useMessages } from '../../shared/i18n/use-messages'
import type { BlockFaces, BlockSlab } from './block-face'
import type { BlockFacePress } from './block-face-view'
import { type BlockSettings, DEFAULT_BLOCK_SETTINGS } from './block-settings'
import { BlockShape } from './block-shape'
import type { BlockLayers } from './layer-stack'
import { OpenableBlock } from './openable-block'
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
  isDriven,
  label,
  hintId,
  dragLabel,
  isOpen,
}: {
  isDriven: boolean
  label: string
  hintId: string
  dragLabel: string | undefined
  /** While open in layers, the faces the hint tells of cannot be used. */
  isOpen: boolean
}) {
  if (!isDriven) {
    return { 'aria-hidden': true }
  }
  return {
    role: 'group',
    'aria-label': label,
    ...(!isOpen && { 'aria-describedby': hintId }),
    // Takes the focus of a face that turns inert.
    tabIndex: -1,
    ...(dragLabel !== undefined && { 'data-cursor': dragLabel }),
  }
}

/** What makes the faces buttons that turn to the front. */
function toFacePress({
  frontFaceIndex,
  turnByFaces,
  chapterFaceIndex,
  drag,
}: {
  frontFaceIndex: number
  turnByFaces: (step: number) => void
  chapterFaceIndex: number | undefined
  drag: { isEnabled: boolean; label: string }
}): BlockFacePress {
  return {
    frontFaceIndex,
    cursorLabel: toDragCursorLabel(drag.isEnabled, drag.label),
    onFaceKeyDown: (event) => {
      const step = toTurnStepFromKey(event, frontFaceIndex)
      if (step !== undefined) {
        event.preventDefault()
        turnByFaces(step)
      }
    },
    onFacePress: (faceIndex) => {
      turnByFaces(toTurnStepToFace(frontFaceIndex, faceIndex))
    },
    ringedFaceIndex: toRingedFaceIndex(chapterFaceIndex, frontFaceIndex),
  }
}

/** The room around the Block: none for the gallery, whose slabs shrink round
 * their centre on a short window (the ‹ › control under them keeps its size
 * and place); a project page's is its mockup's box, which the opened layers
 * fill. */
function toFrameClasses(
  isGallery: boolean,
  isOpenable: boolean,
  isBareWhenLinear: boolean,
) {
  if (isGallery) {
    return 'p-0 short:scale-85'
  }
  if (isOpenable) {
    return 'px-16 pt-12'
  }
  const room = isBareWhenLinear
    ? 'immersive:px-20 immersive:pt-12'
    : 'px-20 pt-12'
  // The server's page may land on the gallery (`stage-arrival.ts`).
  return `${room} immersive:arriving-gallery:p-0 immersive:arriving-gallery:short:scale-85`
}

/** The chapter's face is ringed only while it is the one at the front. */
function toRingedFaceIndex(chapter: number | undefined, front: number) {
  return chapter === front ? chapter : undefined
}

interface BlockProps {
  /** What a project page's Block opens into, while its chapter asks. */
  layers?: BlockLayers | undefined
  /** The face that stands for the chapter being read, ringed at the front. */
  chapterFaceIndex?: number | undefined
  /**
   * No room around the Block in the linear layout (mockup HomeMobile, board
   * HomeLineare): it stands centred in the Stage's box.
   */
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
  layers,
}: BlockProps) {
  const { immersive } = useMessages()
  const isDriven = scene !== undefined
  const hintId = useId()
  const words = toCursorWords(immersive, { cursorLabel, openLabel })
  const {
    dragAreaRef,
    blockRef,
    frontFaceIndex,
    arrangement,
    turnByFaces,
    hoverSlab,
    stackRef,
    setLayerElement,
    setFaceElement,
    setCapElement,
  } = useBlockDrive(scene, settings, { stageRef, layers })
  const isGallery = isDriven && arrangement === 'gallery'
  const groupProps = toGroupProps({
    isDriven,
    label: immersive.blockLabel,
    hintId,
    isOpen: arrangement === 'layers',
    dragLabel: settings.drag.isEnabled && !isGallery ? words.drag : undefined,
  })
  return (
    <>
      <Stack
        ref={dragAreaRef}
        {...groupProps}
        align="center"
        className={`touch-pan-y select-none transform-3d ${toFrameClasses(isGallery, layers !== undefined, isBareWhenLinear)} data-cursor:cursor-grab`}
      >
        <OpenableBlock
          layers={layers}
          isOpen={arrangement === 'layers'}
          driven={isDriven ? { stackRef, setLayerElement } : undefined}
        >
          <BlockShape
            faces={faces}
            size={settings.size}
            tiltDeg={settings.tiltDeg}
            blockRef={blockRef}
            openLabel={words.open}
            slabs={slabs}
            facePress={
              isDriven && !isGallery
                ? toFacePress({
                    frontFaceIndex,
                    turnByFaces,
                    chapterFaceIndex,
                    drag: {
                      isEnabled: settings.drag.isEnabled,
                      label: words.drag,
                    },
                  })
                : undefined
            }
            driven={
              isDriven
                ? {
                    arrangement,
                    setFaceElement,
                    setCapElement,
                    onSlabHover: hoverSlab,
                  }
                : undefined
            }
          />
        </OpenableBlock>
      </Stack>
      {'aria-describedby' in groupProps && (
        <VisuallyHidden id={hintId}>
          {immersive.blockKeyboardHint}
        </VisuallyHidden>
      )}
    </>
  )
}
