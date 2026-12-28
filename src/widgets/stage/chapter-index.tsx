import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { useMessages } from '../../shared/i18n/use-messages'
import type { StageChapter } from './stage-chapter'

/**
 * Before the drive has the Block the entry of the chapter the server's page
 * lands on shows as the active one (`index-arriving-*`): `arrival-script.tsx`
 * marks it, by its chapter's id, before React hydrates it. Spread, as `Stack`
 * passes the warning's switch on but does not type it.
 */
function toEntryMark(chapterId: string) {
  return { 'data-index-chapter': chapterId, suppressHydrationWarning: true }
}

/** An entry's ink and bar: the active one's, or any other's. */
function toEntryClasses(isActive: boolean) {
  return isActive
    ? {
        ink: 'text-primary index-arriving-elsewhere:text-secondary',
        bar: 'w-12 index-arriving-elsewhere:w-4',
      }
    : {
        ink: 'text-secondary index-arriving-here:text-primary',
        bar: 'w-4 index-arriving-here:w-12',
      }
}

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
        const entryClasses = toEntryClasses(isActive)
        return (
          <Stack
            key={chapter.id}
            as="button"
            direction="horizontal"
            align="center"
            gap={3}
            aria-current={isActive ? 'step' : undefined}
            {...toEntryMark(chapter.id)}
            onClick={() => {
              onGoToChapter(chapterIndex)
            }}
            className={`min-h-7.5 cursor-pointer rounded-xs focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent ${entryClasses.ink}`}
          >
            {/* A name past the index name's limit (a title it fell back
                to) stays on one line, cut at that width; the button keeps
                the whole name. */}
            <Text
              size="sm"
              weight="semibold"
              color="inherit"
              className="max-w-index-name truncate"
            >
              {chapter.indexLabel ?? chapter.eyebrow}
            </Text>
            <Stack
              aria-hidden="true"
              className={`h-hairline rounded-full bg-current transition-[width] duration-(--duration-medium) ease-(--ease-move) ${entryClasses.bar}`}
            >
              {null}
            </Stack>
          </Stack>
        )
      })}
    </Stack>
  )
}
