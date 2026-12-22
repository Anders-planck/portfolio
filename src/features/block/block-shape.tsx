import { Stack } from '@astryxdesign/core/Stack'
import type { ReactNode, Ref } from 'react'

import type { BlockFaces, BlockSlab } from './block-face'
import { type BlockFacePress, GallerySlab, StillFace } from './block-face-view'
import type { BlockArrangement } from './block-pose'
import type { BlockSettings } from './block-settings'

/** Face n sits n quarter turns around the vertical axis. */
const FACE_TURN_CLASSES = [
  'rotate-y-0',
  'rotate-y-90',
  'rotate-y-180',
  'rotate-y-270',
  'rotate-y-0',
] as const

/**
 * The box of each size step: the Block, how far a face stands out (half the
 * width, so the section is square) and the caps (as wide as the Block, half
 * its height away from the middle). `BLOCK_SIZES_REM` says the same boxes in
 * rem, for the frames a driven Block writes.
 */
const SIZE_CLASSES: Record<
  BlockSettings['size'],
  { block: string; face: string; cap: string; capDepth: string }
> = {
  compact: {
    block: 'h-68 w-44',
    face: 'translate-z-22',
    cap: 'top-12 h-44',
    capDepth: 'translate-z-34',
  },
  project: {
    block: 'h-80 w-52',
    face: 'translate-z-26',
    cap: 'top-14 h-52',
    capDepth: 'translate-z-40',
  },
  small: {
    block: 'h-64 w-40',
    face: 'translate-z-20',
    cap: 'top-12 h-40',
    capDepth: 'translate-z-32',
  },
  medium: {
    block: 'h-80 w-48',
    face: 'translate-z-24',
    cap: 'top-16 h-48',
    capDepth: 'translate-z-40',
  },
  large: {
    block: 'h-96 w-56',
    face: 'translate-z-28',
    cap: 'top-20 h-56',
    capDepth: 'translate-z-48',
  },
}

const TILT_CLASSES: Record<BlockSettings['tiltDeg'], string> = {
  0: 'rotate-x-0',
  7: '-rotate-x-7',
  12: '-rotate-x-12',
  14: '-rotate-x-14',
  21: '-rotate-x-21',
  28: '-rotate-x-28',
}

/** The face slot only the gallery shows (the fifth slab). */
const GALLERY_ONLY_SLOT_INDEX = 4

const PART_MOTION_CLASSES = 'transition-face'

/**
 * What a driven Block adds to its shape: the gallery's slabs, how the parts
 * sit now, and how to reach the parts the frames are written to.
 */
export interface BlockDrivenParts {
  arrangement: BlockArrangement
  slabs: readonly BlockSlab[]
  setFaceElement: (slotIndex: number) => Ref<HTMLElement>
  setCapElement: (capIndex: number) => Ref<HTMLElement>
  onSlabHover: (slabIndex: number | undefined) => void
}

/** A driven part holds the whole frame: the box's own depth goes. */
const PLACED_PART_CLASSES = 'in-data-driven:translate-none'

/** One slot of the Block: the turned wrapper the frames move, and what it holds. */
function FaceSlot({
  slotIndex,
  motionRef,
  isDriven,
  sizeClasses,
  children,
}: {
  slotIndex: number
  motionRef?: Ref<HTMLElement> | undefined
  isDriven: boolean
  sizeClasses: (typeof SIZE_CLASSES)[BlockSettings['size']]
  children: (faceClasses: string) => ReactNode
}) {
  const turnClasses = FACE_TURN_CLASSES[slotIndex] ?? ''
  return (
    <Stack
      {...(motionRef !== undefined && { ref: motionRef })}
      className={`absolute inset-0 transform-3d ${turnClasses} ${isDriven ? PART_MOTION_CLASSES : ''}`}
    >
      {children(`${sizeClasses.face} ${PLACED_PART_CLASSES}`)}
    </Stack>
  )
}

/**
 * The geometry of the Block in CSS 3D (ADR 0007): four faces around the
 * vertical axis and a cap on top and bottom, at the rest pose (leaning back
 * by the scene's tilt, a little turned). At rest each face is a turned
 * wrapper with the face pushed out inside it, since Tailwind's `translate`
 * applies before `rotate`. The rest classes stay on a driven Block (`driven`)
 * until the drive has written its first frame (`data-driven`), so it is never
 * without its faces in place. That frame and the next ones go to the wrappers
 * and the caps whole (stage, arrangement, gallery); its
 * transform eases through the transition, except while `data-dragging` is
 * set. With `facePress` the faces are buttons (resolution 4); in the
 * gallery they are the slabs, links to their projects.
 */
export function BlockShape({
  faces,
  size,
  tiltDeg,
  blockRef,
  facePress,
  driven,
  openLabel = '',
}: {
  faces: BlockFaces
  size: BlockSettings['size']
  tiltDeg: BlockSettings['tiltDeg']
  blockRef?: Ref<HTMLElement>
  facePress?: BlockFacePress | undefined
  driven?: BlockDrivenParts | undefined
  openLabel?: string
}) {
  const sizeClasses = SIZE_CLASSES[size]
  const isDriven = driven !== undefined
  const isGallery = driven?.arrangement === 'gallery'
  const capMotion = isDriven ? PART_MOTION_CLASSES : ''
  return (
    <Stack
      {...(blockRef !== undefined && { ref: blockRef })}
      data-block=""
      className={`relative ${sizeClasses.block} transform-3d ${TILT_CLASSES[tiltDeg]} rotate-y-20 transition-transform duration-(--duration-medium-max) ease-(--ease-move) data-dragging:transition-none`}
    >
      {faces.map((face, faceIndex) => {
        const slab = driven?.slabs[faceIndex]
        return (
          <FaceSlot
            key={face.key}
            slotIndex={faceIndex}
            motionRef={driven?.setFaceElement(faceIndex)}
            isDriven={isDriven}
            sizeClasses={sizeClasses}
          >
            {(faceClasses) =>
              isGallery && slab !== undefined ? (
                <GallerySlab
                  slab={slab}
                  slabIndex={faceIndex}
                  onSlabHover={driven.onSlabHover}
                  openLabel={openLabel}
                />
              ) : (
                <StillFace
                  face={face}
                  faceIndex={faceIndex}
                  faceClasses={faceClasses}
                  facePress={facePress}
                />
              )
            }
          </FaceSlot>
        )
      })}
      {driven !== undefined && (
        <FaceSlot
          slotIndex={GALLERY_ONLY_SLOT_INDEX}
          motionRef={driven.setFaceElement(GALLERY_ONLY_SLOT_INDEX)}
          isDriven
          sizeClasses={sizeClasses}
        >
          {() =>
            isGallery && driven.slabs[GALLERY_ONLY_SLOT_INDEX] !== undefined ? (
              <GallerySlab
                slab={driven.slabs[GALLERY_ONLY_SLOT_INDEX]}
                slabIndex={GALLERY_ONLY_SLOT_INDEX}
                onSlabHover={driven.onSlabHover}
                openLabel={openLabel}
              />
            ) : null
          }
        </FaceSlot>
      )}
      <Stack
        {...(driven !== undefined && { ref: driven.setCapElement(0) })}
        className={`absolute inset-x-0 ${sizeClasses.cap} transform-3d rotate-x-90 ${capMotion}`}
      >
        <Stack
          className={`size-full ${sizeClasses.capDepth} ${PLACED_PART_CLASSES} rounded-xs bg-gray-subtle`}
        >
          {null}
        </Stack>
      </Stack>
      <Stack
        {...(driven !== undefined && { ref: driven.setCapElement(1) })}
        className={`absolute inset-x-0 ${sizeClasses.cap} transform-3d -rotate-x-90 ${capMotion}`}
      >
        <Stack
          className={`size-full ${sizeClasses.capDepth} ${PLACED_PART_CLASSES} rounded-xs bg-accent-muted`}
        >
          {null}
        </Stack>
      </Stack>
    </Stack>
  )
}
