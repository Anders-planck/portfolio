import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import type { KeyboardEvent } from 'react'

import { toFaceNumber } from '../../entities/block/to-face-number'
import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import type { BlockFace, BlockSlab } from './block-face'
import { toTurnStepToFace } from './to-turn-step-to-face'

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
  /** What the cursor ring says over a face (the Block's drag label), if dragging works. */
  cursorLabel: string | undefined
  /** The face whose chapter is being read (pages), ringed at the front. */
  ringedFaceIndex?: number | undefined
}

function FaceContent({
  number,
  year,
  detail,
  title,
  isTitleTight = false,
  color,
  isShowingDetail,
  look = 'scene',
}: {
  number: string
  year: string
  detail: string
  title: string
  isTitleTight?: boolean
  color: string
  isShowingDetail: boolean
  look?: FaceLook
}) {
  const detailOpacity = isShowingDetail ? 'opacity-80' : 'opacity-0'
  return (
    <Stack
      justify="between"
      padding={look === 'scene' ? 6 : 5}
      className={`size-full rounded-xs border border-border text-start transition-shadow duration-(--duration-medium) ease-(--ease-move) ${color} ${look === 'ringed' ? 'ring-3 ring-accent-bg' : ''}`}
    >
      <Stack direction="horizontal" justify="between">
        {/* A bare ordinal, the same in every locale: no copy to translate. */}
        <Text type="code" size="sm" color="inherit">
          {number}
        </Text>
        <Text
          type="code"
          size="sm"
          color="inherit"
          className={look === 'scene' ? detailOpacity : ''}
        >
          {year}
        </Text>
      </Stack>
      <Stack gap={1}>
        <Text
          size="sm"
          weight="semibold"
          color="inherit"
          className={detailOpacity}
        >
          {detail}
        </Text>
        <Text
          as="span"
          size="xl"
          weight="bold"
          color="inherit"
          className={`leading-face-label ${look === 'scene' ? '' : 'break-normal'} ${isTitleTight ? 'tracking-face-label' : ''}`}
        >
          {title}
        </Text>
      </Stack>
    </Stack>
  )
}

/** A scene's face, a page's, or a page's ringed while its chapter is read. */
type FaceLook = 'scene' | 'page' | 'ringed'

export function StillFace({
  face,
  faceIndex,
  faceClasses,
  facePress,
}: {
  face: BlockFace
  faceIndex: number
  faceClasses: string
  facePress: BlockFacePress | undefined
}) {
  const content = (
    <FaceContent
      number={face.number ?? toFaceNumber(faceIndex)}
      year={face.detail}
      detail=""
      title={face.label}
      isTitleTight={face.isLabelTight === true}
      color={PROJECT_COLOR_CLASSES[face.colorToken]}
      isShowingDetail={false}
      look={
        face.isDetailShown !== true
          ? 'scene'
          : faceIndex === facePress?.ringedFaceIndex
            ? 'ringed'
            : 'page'
      }
    />
  )
  if (facePress === undefined) {
    return (
      <Stack className={`absolute inset-0 ${faceClasses}`}>{content}</Stack>
    )
  }
  return (
    <Stack
      as="button"
      aria-current={faceIndex === facePress.frontFaceIndex ? 'true' : undefined}
      // The face behind the Block is out of sight: no tab stop (the arrow
      // keys and a press still reach it).
      tabIndex={
        isFaceBehind(facePress.frontFaceIndex, faceIndex) ? -1 : undefined
      }
      onClick={() => {
        facePress.onFacePress(faceIndex)
      }}
      onKeyDown={facePress.onFaceKeyDown}
      data-cursor={facePress.cursorLabel}
      className={`absolute inset-0 ${faceClasses} cursor-pointer text-start focus-visible:outline-2 focus-visible:outline-primary`}
    >
      {content}
    </Stack>
  )
}

/** A slab of the gallery as it is drawn, without its link. */
function SlabContent({
  slab,
  slabIndex,
}: {
  slab: BlockSlab
  slabIndex: number
}) {
  return (
    <FaceContent
      number={toFaceNumber(slabIndex)}
      year={String(slab.year)}
      detail={slab.line}
      title={slab.title}
      color={PROJECT_COLOR_CLASSES[slab.colorToken]}
      isShowingDetail
    />
  )
}

/**
 * The slab a face slot shows while the server's page lands on the gallery,
 * until the drive has the Block (`arriving-gallery`): a picture only, as the
 * Block is hidden from assistive technology then; the links are the driven
 * Block's (`GallerySlab`).
 */
export function ArrivingSlab({
  slab,
  slabIndex,
}: {
  slab: BlockSlab
  slabIndex: number
}) {
  return (
    <Stack
      aria-hidden="true"
      data-arriving-slab=""
      className="hidden size-full immersive:arriving-gallery:flex"
    >
      <SlabContent slab={slab} slabIndex={slabIndex} />
    </Stack>
  )
}

export function GallerySlab({
  slab,
  slabIndex,
  onSlabHover,
  openLabel,
}: {
  slab: BlockSlab
  slabIndex: number
  onSlabHover: (slabIndex: number | undefined) => void
  openLabel: string
}) {
  return (
    <Stack className="relative size-full">
      <SlabContent slab={slab} slabIndex={slabIndex} />
      <Link
        href={slab.href}
        draggable={false}
        data-cursor={openLabel}
        data-cursor-wide=""
        onPointerEnter={() => {
          onSlabHover(slabIndex)
        }}
        onPointerLeave={() => {
          onSlabHover(undefined)
        }}
        className="absolute inset-0 rounded-xs focus-visible:outline-2 focus-visible:outline-primary"
      >
        <VisuallyHidden>{slab.title}</VisuallyHidden>
      </Link>
    </Stack>
  )
}
