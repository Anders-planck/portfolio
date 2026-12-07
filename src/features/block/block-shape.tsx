import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { KeyboardEvent, Ref } from 'react'

import { toFaceNumber } from '../../entities/block/to-face-number'
import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import type { BlockFace, BlockFaces } from './block-face'
import type { BlockSettings } from './block-settings'
import { toTurnStepToFace } from './to-turn-step-to-face'

/** Face n sits n quarter turns around the vertical axis. */
const FACE_TURN_CLASSES = [
  'rotate-y-0',
  'rotate-y-90',
  'rotate-y-180',
  'rotate-y-270',
] as const

/**
 * The box of each size step: the Block, how far a face stands out (half the
 * width, so the section is square) and the caps (as wide as the Block, half
 * its height away from the middle).
 */
const SIZE_CLASSES: Record<
  BlockSettings['size'],
  { block: string; face: string; cap: string; capDepth: string }
> = {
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
  14: '-rotate-x-14',
  21: '-rotate-x-21',
  28: '-rotate-x-28',
}

/** The turns away of the face behind the Block. */
const OPPOSITE_FACE_STEP = 2

function isFaceBehind(frontFaceIndex: number, faceIndex: number) {
  return (
    Math.abs(toTurnStepToFace(frontFaceIndex, faceIndex)) === OPPOSITE_FACE_STEP
  )
}

/** What makes the faces buttons: pressing one turns it to the front. */
export interface BlockFacePress {
  frontFaceIndex: number
  onFacePress: (faceIndex: number) => void
  onFaceKeyDown: (event: KeyboardEvent) => void
}

function FaceContent({
  face,
  faceIndex,
}: {
  face: BlockFace
  faceIndex: number
}) {
  return (
    <>
      <Stack direction="horizontal" justify="between">
        {/* A bare ordinal, the same in every locale: no copy to translate. */}
        <Text type="code" color="inherit">
          {toFaceNumber(faceIndex)}
        </Text>
        <Text type="code" color="inherit">
          {face.detail}
        </Text>
      </Stack>
      <Text size="xl" weight="bold" color="inherit">
        {face.label}
      </Text>
    </>
  )
}

/**
 * The geometry of the Block in CSS 3D (ADR 0007): four faces around the
 * vertical axis and a cap on top and bottom, at the rest pose (leaning back
 * by the scene's tilt, a little turned). Each face is a turned wrapper with
 * the face pushed out inside it, since Tailwind's `translate` applies
 * before `rotate`. A driven Block writes its transform over the rest pose
 * through `blockRef`; the transition eases it, except while `data-dragging`
 * is set. With `facePress` the faces are buttons (resolution 4).
 */
export function BlockShape({
  faces,
  size,
  tiltDeg,
  blockRef,
  facePress,
}: {
  faces: BlockFaces
  size: BlockSettings['size']
  tiltDeg: BlockSettings['tiltDeg']
  blockRef?: Ref<HTMLElement>
  facePress?: BlockFacePress | undefined
}) {
  const sizeClasses = SIZE_CLASSES[size]
  return (
    <Stack
      {...(blockRef !== undefined && { ref: blockRef })}
      className={`relative ${sizeClasses.block} transform-3d ${TILT_CLASSES[tiltDeg]} rotate-y-20 transition-transform duration-(--duration-slow) ease-(--ease-move) data-dragging:transition-none`}
    >
      {faces.map((face, faceIndex) => {
        const faceClasses = `absolute inset-0 ${sizeClasses.face} rounded-inner border border-border text-start ${PROJECT_COLOR_CLASSES[face.colorToken]}`
        return (
          <Stack
            key={face.key}
            className={`absolute inset-0 transform-3d ${FACE_TURN_CLASSES[faceIndex] ?? ''}`}
          >
            {facePress === undefined ? (
              <Stack justify="between" padding={6} className={faceClasses}>
                <FaceContent face={face} faceIndex={faceIndex} />
              </Stack>
            ) : (
              <Stack
                as="button"
                justify="between"
                padding={6}
                aria-current={
                  faceIndex === facePress.frontFaceIndex ? 'true' : undefined
                }
                // The face behind the Block is out of sight: no tab stop (the
                // arrow keys and a press still reach it).
                tabIndex={
                  isFaceBehind(facePress.frontFaceIndex, faceIndex)
                    ? -1
                    : undefined
                }
                onClick={() => {
                  facePress.onFacePress(faceIndex)
                }}
                onKeyDown={facePress.onFaceKeyDown}
                className={`${faceClasses} cursor-pointer focus-visible:outline-2 focus-visible:outline-primary`}
              >
                <FaceContent face={face} faceIndex={faceIndex} />
              </Stack>
            )}
          </Stack>
        )
      })}
      <Stack
        className={`absolute inset-x-0 ${sizeClasses.cap} transform-3d rotate-x-90`}
      >
        <Stack
          className={`size-full ${sizeClasses.capDepth} rounded-inner bg-gray-subtle`}
        >
          {null}
        </Stack>
      </Stack>
      <Stack
        className={`absolute inset-x-0 ${sizeClasses.cap} transform-3d -rotate-x-90`}
      >
        <Stack
          className={`size-full ${sizeClasses.capDepth} rounded-inner bg-accent-muted`}
        >
          {null}
        </Stack>
      </Stack>
    </Stack>
  )
}
