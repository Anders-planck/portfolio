import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { useMessages } from '../../shared/i18n/use-messages'
import type { StageChapter } from './stage-chapter'

/**
 * The Chapter index on the right of an immersive page (mockup Home): each
 * chapter by its name with a short bar that stretches while it is the
 * active one, which is marked `aria-current="step"`. A button goes to its
 * chapter.
 */
export function ChapterIndex({
  chapters,
  activeChapterIndex,
  onGoToChapter,
}: {
  chapters: readonly Pick<StageChapter, 'id' | 'eyebrow' | 'indexLabel'>[]
  activeChapterIndex: number
  onGoToChapter: (chapterIndex: number) => void
}) {
  const { immersive } = useMessages()
  return (
    <Stack
      as="nav"
      aria-label={immersive.chapterIndexLabel}
      align="end"
      gap={2}
    >
      {chapters.map((chapter, chapterIndex) => {
        const isActive = chapterIndex === activeChapterIndex
        return (
          <Stack
            key={chapter.id}
            as="button"
            direction="horizontal"
            align="center"
            gap={3}
            aria-current={isActive ? 'step' : undefined}
            onClick={() => {
              onGoToChapter(chapterIndex)
            }}
            className={`min-h-7.5 cursor-pointer rounded-xs focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary ${isActive ? 'text-primary' : 'text-secondary'}`}
          >
            <Text size="sm" weight="semibold" color="inherit">
              {chapter.indexLabel ?? chapter.eyebrow}
            </Text>
            <Stack
              aria-hidden="true"
              className={`h-0.5 rounded-full bg-current transition-[width] duration-(--duration-medium) ease-(--ease-move) ${isActive ? 'w-12' : 'w-4'}`}
            >
              {null}
            </Stack>
          </Stack>
        )
      })}
    </Stack>
  )
}
