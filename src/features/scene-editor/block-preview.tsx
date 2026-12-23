import { Center } from '@astryxdesign/core/Center'
import { Heading } from '@astryxdesign/core/Heading'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { SceneFields } from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import {
  FACE_NUMBER_PX,
  type PreviewFace,
  toFaceToneClasses,
} from './face-tone'

const COPY = CMS_HOME_MESSAGES.scene

/**
 * The drawing is Home's Block, smaller: a middle face 10rem wide, as the boards
 * draw it, against the site's own. Box and perspective shrink together, so it
 * is seen exactly as Home shows it.
 */
const DRAWN_WIDTH_REM = 10
const FACE_LABEL_PX = 17

/** Home's Block as the site draws it, handed in by the page. */
export interface SiteBlock {
  sizes: Record<SceneFields['size'], { widthRem: number; heightRem: number }>
  restYawDeg: number
}

/** The four faces and the top of the Block, turned as asked. */
function BlockDrawing({
  faces,
  size,
  sizes,
  transform,
}: {
  faces: readonly PreviewFace[]
  size: SceneFields['size']
  sizes: SiteBlock['sizes']
  transform: string
}) {
  const { widthRem, heightRem } = sizes[size]
  const siteWidthRem = sizes.medium.widthRem
  const scale = widthRem / siteWidthRem
  const toDrawnRem = (rem: number) =>
    `${String(Math.round((rem * DRAWN_WIDTH_REM * 1000) / siteWidthRem) / 1000)}rem`
  const width = toDrawnRem(widthRem)
  const height = toDrawnRem(heightRem)
  return (
    <VStack
      className="relative transform-3d"
      style={{
        width,
        height,
        transform,
      }}
    >
      {faces.map((face, faceIndex) => (
        <VStack
          key={face.key}
          justify="between"
          className={`absolute inset-0 rounded-sm border border-(--color-text-primary)/12 p-3 backface-hidden ${toFaceToneClasses(face.project)}`}
          style={{
            transform: `rotateY(${String(faceIndex * 90)}deg) translateZ(${toDrawnRem(widthRem / 2)})`,
          }}
        >
          <Text
            type="body"
            weight="semibold"
            color="inherit"
            style={{ fontSize: FACE_NUMBER_PX * scale }}
          >
            {face.number}
          </Text>
          <Text
            type="body"
            weight="semibold"
            color="inherit"
            className="leading-(--leading-face-label)"
            style={{ fontSize: FACE_LABEL_PX * scale }}
          >
            {face.label}
          </Text>
        </VStack>
      ))}
      <VStack
        className="bg-gray-subtle absolute inset-x-0 rounded-sm border border-(--color-text-primary)/8"
        style={{
          top: toDrawnRem((heightRem - widthRem) / 2),
          height: width,
          transform: `rotateX(90deg) translateZ(${toDrawnRem(heightRem / 2)})`,
        }}
      />
    </VStack>
  )
}

/**
 * The Block halfway through a chapter, drawn still: its turn, size, tilt and
 * perspective. The chapter's scale and arrangement show only in the preview.
 */
export function BlockPreview({
  faces,
  siteBlock,
  size,
  perspective,
  tiltDeg,
  turnDeg,
  chapters,
  chapterKey,
  onChapterChange,
}: {
  faces: readonly PreviewFace[]
  siteBlock: SiteBlock
  size: SceneFields['size']
  perspective: SceneFields['perspective']
  tiltDeg: number
  /** How far the Block has turned from square, rest turn included. */
  turnDeg: number
  chapters: readonly { key: string; name: string }[]
  chapterKey: string
  onChapterChange: (chapterKey: string) => void
}) {
  return (
    <VStack
      gap={3}
      className="bg-muted @xl:order-none order-first self-stretch rounded-lg p-4"
    >
      <Heading level={3} accessibilityLevel={2}>
        {COPY.preview}
      </Heading>
      <Center
        role="img"
        aria-label={COPY.previewLabel(
          faces
            .map((face) => face.label || COPY.faceUnnamed(face.number))
            .join(', '),
        )}
        // The boards: 340px beside the rows, the drawing and 30px around it
        // on a phone.
        className="cms-split:min-h-85 flex-1 py-7.5"
        // Angles and measures are the draft's own values.
        style={{
          perspective: `calc(var(--perspective-${perspective}) * ${String(DRAWN_WIDTH_REM)} / ${String(siteBlock.sizes.medium.widthRem)})`,
        }}
      >
        <BlockDrawing
          faces={faces}
          size={size}
          sizes={siteBlock.sizes}
          transform={`rotateX(${String(-tiltDeg)}deg) rotateY(${String(turnDeg)}deg)`}
        />
      </Center>
      <SegmentedControl
        label={COPY.previewChapter}
        value={chapterKey}
        size="sm"
        // The boards' `.tight`: across the box, each as wide as its word.
        className="h-auto w-full flex-wrap *:flex-auto"
        onChange={onChapterChange}
      >
        {chapters.map((chapter) => (
          <SegmentedControlItem
            key={chapter.key}
            value={chapter.key}
            label={chapter.name}
          />
        ))}
      </SegmentedControl>
    </VStack>
  )
}
