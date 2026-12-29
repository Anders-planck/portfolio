import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useCallback, useRef } from 'react'

import { useMessages } from '../../shared/i18n/use-messages'
import { useOnStageProgress } from '../../shared/stage-progress/stage-progress-store'

/**
 * The bar along the foot of an immersive Stage (mockup Home): a hint while
 * the opening shows (`hasHint`), and a track that fills as the reader
 * scrolls. Decorative: the header's counter and the chapter index say where
 * the reader is.
 */
export function StageProgressBar({
  hasHint,
  hasSlabHint,
  hasPortrait = false,
}: {
  hasHint: boolean
  hasSlabHint: boolean
  /** A portrait stands at the foot's start: the hint starts after it. */
  hasPortrait?: boolean
}) {
  const { immersive } = useMessages()
  const fillRef = useRef<HTMLDivElement>(null)
  // Written to the element as the reader scrolls: no render per percent.
  const writePercent = useCallback((percent: number) => {
    if (fillRef.current !== null) {
      fillRef.current.style.width = `${String(percent)}%`
    }
  }, [])
  useOnStageProgress(writePercent)
  return (
    <>
      {hasSlabHint && (
        <Text
          size="sm"
          color="secondary"
          justify="center"
          aria-hidden="true"
          className="absolute inset-x-0 bottom-raised-24 immersive:animate-fade immersive:short:bottom-18 immersive:very-short:hidden"
          data-slab-hint=""
        >
          {immersive.slabHint}
        </Text>
      )}
      <Stack
        aria-hidden="true"
        direction="horizontal"
        align="center"
        gap={4}
        data-stage-bar=""
        className="absolute inset-x-frame bottom-12"
      >
        <Stack className="flex-1">
          {hasHint && (
            <Text
              size="sm"
              color="secondary"
              className={`immersive:animate-fade ${hasPortrait ? 'ml-76' : ''}`}
            >
              {immersive.scrollHint}
            </Text>
          )}
        </Stack>
        <Stack className="h-hairline w-48 overflow-hidden rounded-full bg-(--color-track)">
          <Stack ref={fillRef} height="100%" className="bg-accent-bg">
            {null}
          </Stack>
        </Stack>
      </Stack>
    </>
  )
}
