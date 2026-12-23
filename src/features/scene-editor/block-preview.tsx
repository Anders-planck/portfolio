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

/** The drawing's face in px, at the middle size, as the boards draw it. */
const FACE_WIDTH = 160
const FACE_HEIGHT = 256
const FACE_LABEL_PX = 17
const SIZE_SCALES: Record<SceneFields['size'], number> = {
  small: 0.8,
  medium: 1,
  large: 1.2,
}
const PERSPECTIVES_PX: Record<SceneFields['perspective'], number> = {
  normal: 700,
  midrange: 1100,
  distant: 1800,
}

/** The four faces and the top of the Block, turned as asked. */
function BlockDrawing({
  faces,
  scale,
  transform,
}: {
  faces: readonly PreviewFace[]
  scale: number
  transform: string
}) {
  const width = FACE_WIDTH * scale
  const height = FACE_HEIGHT * scale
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
            transform: `rotateY(${String(faceIndex * 90)}deg) translateZ(${String(width / 2)}px)`,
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
          top: (height - width) / 2,
          height: width,
          transform: `rotateX(90deg) translateZ(${String(height / 2)}px)`,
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
  size,
  perspective,
  tiltDeg,
  turnDeg,
  chapters,
  chapterKey,
  onChapterChange,
}: {
  faces: readonly PreviewFace[]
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
        className="cms-split:min-h-85 min-h-79 flex-1"
        // Angles and measures are the draft's own values.
        style={{ perspective: PERSPECTIVES_PX[perspective] }}
      >
        <BlockDrawing
          faces={faces}
          scale={SIZE_SCALES[size]}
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
