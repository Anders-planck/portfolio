import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { type ReactNode, type Ref, useEffect, useRef, useState } from 'react'

import type { ProjectColorToken } from '../../entities/project/project-color'
import { markOnEntry } from '../../features/motion/mark-on-entry'
import { useMotionSettings } from '../../features/motion/use-motion-settings'
import { Slab } from '../../features/slab/slab'
import { Ritratto } from '../../shared/ui/ritratto'
import { useImmersiveLayout } from '../../widgets/stage/use-immersive-layout'
import { driveSlabGallery, type SlabGalleryDrive } from './drive-slab-gallery'
import { toOrdinal } from './to-slab-gallery-items'
import { toGalleryScrollLengthInViewports } from './to-slab-gallery-scroll'

/** One slab of the gallery, its copy already in the reader's language. */
export interface SlabGalleryItem {
  key: string
  /** Its place among all the projects, e.g. "05". */
  ordinal: string
  href: string
  title: string
  line: string
  proof: string
  kindLabel: string
  year: string
  colorToken: ProjectColorToken
}

/** The place and name of the middle slab, and how far the gallery has gone. */
function GalleryFoot({
  position,
  title,
  barRef,
}: {
  position: string
  title: string
  barRef: Ref<HTMLDivElement>
}) {
  return (
    <Stack
      aria-live="polite"
      direction="horizontal"
      align="center"
      gap={6}
      className="hidden immersive:absolute immersive:inset-x-frame immersive:bottom-12 immersive:flex"
    >
      <Stack gap={0} className="ml-62 flex-1">
        <Text type="code" size="sm" color="secondary">
          {position}
        </Text>
        <Text size="lg" weight="bold">
          {title}
        </Text>
      </Stack>
      <Stack
        aria-hidden="true"
        className="h-hairline w-64 overflow-hidden rounded-full bg-(--color-track)"
      >
        <Stack ref={barRef} height="100%" className="bg-accent-bg">
          {null}
        </Stack>
      </Stack>
    </Stack>
  )
}

/** The scroll the slabs pass along, after the first screen. */
function GalleryScroll({ lengthInViewports }: { lengthInViewports: number }) {
  return lengthInViewports > 0 ? (
    <Stack
      aria-hidden="true"
      height={`${String(lengthInViewports * 100)}svh`}
      className="hidden immersive:flex"
    >
      {null}
    </Stack>
  ) : null
}

/**
 * Drives the slabs while the layout is immersive, and tells which one is at
 * the middle. `slabKeys` names the slabs shown, in order.
 */
function useSlabGalleryDrive(slabKeys: string) {
  const isImmersive = useImmersiveLayout()
  const { cardTiltPitchDeg, cardTiltYawDeg } = useMotionSettings().knobs
  const sectionRef = useRef<HTMLElement>(null)
  const slabElementsRef = useRef<(HTMLElement | null)[]>([])
  const driveRef = useRef<SlabGalleryDrive | null>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const [centredIndex, setCentredIndex] = useState(0)

  useEffect(() => {
    const section = sectionRef.current
    const slabElements = slabElementsRef.current
      .slice(0, slabKeys === '' ? 0 : slabKeys.split(' ').length)
      .filter((element) => element !== null)
    if (!isImmersive || section === null || slabElements.length === 0) {
      setCentredIndex(0)
      return undefined
    }
    const drive = driveSlabGallery(
      { section, slabs: slabElements, bar: barRef.current },
      setCentredIndex,
      { pitchDeg: cardTiltPitchDeg, yawDeg: cardTiltYawDeg },
    )
    driveRef.current = drive
    return () => {
      drive.stop()
      driveRef.current = null
    }
  }, [isImmersive, slabKeys, cardTiltPitchDeg, cardTiltYawDeg])

  return { sectionRef, slabElementsRef, barRef, driveRef, centredIndex }
}

/** The board's stagger: 60 ms a row, the eighth and later together. */
const STAGGER_CLASSES = [
  'entrance-step-0',
  'entrance-step-1',
  'entrance-step-2',
  'entrance-step-3',
  'entrance-step-4',
  'entrance-step-5',
  'entrance-step-6',
  'entrance-step-7',
] as const

function toStaggerClass(index: number) {
  return STAGGER_CLASSES[Math.min(index, STAGGER_CLASSES.length - 1)] ?? ''
}

/**
 * The Lavori slabs: in the immersive layout (CSS, `immersive:`) a row of
 * slabs in a sticky stage that scrolling passes by, the page as long as
 * the number of slabs asks (resolution 5); focusing a slab scrolls it to the
 * middle. Otherwise a plain list of slabs with their details visible. Every
 * slab is a link in the DOM either way, with a visually hidden description.
 */
export function SlabGallery({
  slabs,
  label,
  toPositionText,
  header,
  cursorLabel,
}: {
  /** What stands above the slabs: title and filters. */
  header: ReactNode
  slabs: readonly SlabGalleryItem[]
  /** Names the list of slabs. */
  label: string
  /** "3 / 9": the slab at the middle among those shown. */
  toPositionText: (index: string, total: string) => string
  /** The word in the cursor ring over a slab (mockup Lavori). */
  cursorLabel: string
}) {
  const slabKeys = slabs.map((slab) => slab.key).join(' ')
  const { sectionRef, slabElementsRef, barRef, driveRef, centredIndex } =
    useSlabGalleryDrive(slabKeys)

  const centred = slabs[centredIndex]
  const scrollLength = toGalleryScrollLengthInViewports(slabs.length)
  return (
    <Stack
      as="section"
      aria-label={label}
      ref={sectionRef}
      className="immersive:-mt-header"
    >
      <Stack
        gap={6}
        className="immersive:sticky immersive:top-0 immersive:h-svh immersive:items-center immersive:justify-center immersive:overflow-hidden immersive:pt-24 immersive:perspective-gallery"
      >
        <Stack className="z-10 w-full immersive:absolute immersive:inset-x-frame immersive:top-lowered-30 immersive:w-auto">
          {header}
        </Stack>
        <Stack
          // Phones: the list staggers in once it is in view (mobile board).
          ref={markOnEntry}
          role="list"
          gap={3}
          className="grid grid-cols-1 sm:grid-cols-2 lg:gap-4 lg:grid-cols-3 immersive:relative immersive:block immersive:h-84 immersive:w-56 immersive:transform-3d"
        >
          {slabs.map((slab, slabIndex) => (
            <Stack
              role="listitem"
              key={slab.key}
              ref={(element) => {
                slabElementsRef.current[slabIndex] = element
              }}
              onFocus={() => driveRef.current?.centreSlab(slabIndex)}
              className={`group immersive:absolute immersive:inset-0 data-posed:immersive:transition-slab max-lg:motion-safe:animate-stagger ${toStaggerClass(slabIndex)}`}
            >
              <Slab
                href={slab.href}
                ordinal={slab.ordinal}
                title={slab.title}
                line={slab.line}
                colorToken={slab.colorToken}
                cursorLabel={cursorLabel}
                details={{
                  kindLabel: slab.kindLabel,
                  year: slab.year,
                  proof: slab.proof,
                }}
              />
            </Stack>
          ))}
        </Stack>
        {/*
         * On the frame's bottom edge, by the count; it points again for each
         * filter. Its room ends 1.5rem under the slabs' row, which stands 3rem
         * below the middle; under 42rem less than 6rem is left, so it goes.
         */}
        <Stack className="hidden immersive:absolute immersive:bottom-0 immersive:left-frame immersive:z-2 immersive:flex [@media(height<42rem)]:hidden [--ritratto-room:calc(50svh-15rem)]">
          <Ritratto
            key={slabs.map((slab) => slab.title).join()}
            gesture="indica"
            heightRem={13}
          />
        </Stack>
        {centred !== undefined && (
          <GalleryFoot
            position={toPositionText(
              toOrdinal(centredIndex),
              toOrdinal(slabs.length - 1),
            )}
            title={centred.title}
            barRef={barRef}
          />
        )}
      </Stack>
      <GalleryScroll lengthInViewports={scrollLength} />
    </Stack>
  )
}
