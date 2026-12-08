import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useEffect, useRef, useState } from 'react'

import type { ProjectColorToken } from '../../entities/project/project-color'
import { useCursorLabel } from '../../features/motion/use-cursor-label'
import { Slab } from '../../features/slab/slab'
import { useMessages } from '../../shared/i18n/use-messages'
import { useImmersiveLayout } from '../../widgets/stage/use-immersive-layout'
import { driveSlabGallery, type SlabGalleryDrive } from './drive-slab-gallery'
import { toGalleryScrollLengthInViewports } from './to-slab-gallery-scroll'

/** One slab of the gallery, its copy already in the reader's language. */
export interface SlabGalleryItem {
  key: string
  href: string
  title: string
  line: string
  proof: string
  kindLabel: string
  year: string
  colorToken: ProjectColorToken
}

/** "01", "02": a bare ordinal for a slab's place. */
function toOrdinal(slabIndex: number): string {
  return String(slabIndex + 1).padStart(2, '0')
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
}: {
  slabs: readonly SlabGalleryItem[]
  /** Names the list of slabs. */
  label: string
  /** "3 / 9": the slab at the middle among those shown. */
  toPositionText: (index: string, total: string) => string
}) {
  const isImmersive = useImmersiveLayout()
  const { immersive } = useMessages()
  const slabCursorLabel = useCursorLabel('slab', immersive.slabCursorLabel)
  const sectionRef = useRef<HTMLElement>(null)
  const slabElementsRef = useRef<(HTMLElement | null)[]>([])
  const driveRef = useRef<SlabGalleryDrive | null>(null)
  const [centredIndex, setCentredIndex] = useState(0)
  const slabKeys = slabs.map((slab) => slab.key).join(' ')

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
      { section, slabs: slabElements },
      setCentredIndex,
    )
    driveRef.current = drive
    return () => {
      drive.stop()
      driveRef.current = null
    }
  }, [isImmersive, slabKeys])

  const centred = slabs[centredIndex]
  const scrollLength = toGalleryScrollLengthInViewports(slabs.length)
  return (
    <Stack as="section" aria-label={label} ref={sectionRef}>
      <Stack className="immersive:sticky immersive:top-0 immersive:h-svh immersive:items-center immersive:justify-center immersive:pt-header">
        <Stack
          role="list"
          gap={4}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 immersive:relative immersive:block immersive:h-84 immersive:w-56 immersive:perspective-distant immersive:transform-3d"
        >
          {slabs.map((slab, slabIndex) => (
            <Stack
              role="listitem"
              key={slab.key}
              ref={(element) => {
                slabElementsRef.current[slabIndex] = element
              }}
              onFocus={() => driveRef.current?.centreSlab(slabIndex)}
              className="group immersive:absolute immersive:inset-0"
            >
              <Slab
                href={slab.href}
                ordinal={toOrdinal(slabIndex)}
                title={slab.title}
                line={slab.line}
                colorToken={slab.colorToken}
                cursorLabel={slabCursorLabel}
                details={{
                  kindLabel: slab.kindLabel,
                  year: slab.year,
                  proof: slab.proof,
                }}
              />
            </Stack>
          ))}
        </Stack>
        {centred !== undefined && (
          <Stack
            aria-live="polite"
            className="hidden immersive:absolute immersive:inset-x-0 immersive:bottom-12 immersive:flex immersive:items-center"
          >
            <Text type="code" color="secondary">
              {toPositionText(String(centredIndex + 1), String(slabs.length))}
            </Text>
            <Text weight="bold">{centred.title}</Text>
          </Stack>
        )}
      </Stack>
      {scrollLength > 0 && (
        <Stack
          aria-hidden="true"
          height={`${String(scrollLength * 100)}svh`}
          className="hidden immersive:flex"
        >
          {null}
        </Stack>
      )}
    </Stack>
  )
}
