import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { toChapterToneClasses } from './chapter-tones'
import type { ScrollRangePercents } from './to-scroll-range-percents'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/**
 * Each visible chapter's share of Home's scroll, as wide as that share; a
 * block opens its chapter. Phones show the figure alone.
 */
export function ChapterStrip({
  chapters,
  onOpen,
}: {
  chapters: readonly {
    key: string
    name: string
    range: ScrollRangePercents | null
  }[]
  onOpen: (chapterKey: string) => void
}) {
  const isPhone = useIsPhoneCms()
  return (
    <HStack
      role="group"
      aria-label={PAGES_COPY.stripLabel}
      wrap="wrap"
      className="gap-0.75"
    >
      {chapters.map(({ key, name, range }, chapterIndex) => {
        if (range === null) {
          return null
        }
        const share =
          range.scrollRangeEndPercent - range.scrollRangeStartPercent
        const percent = PAGES_COPY.percent(String(share))
        return (
          <Button
            key={key}
            label={PAGES_COPY.stripChapter(name, String(share))}
            onClick={() => {
              onOpen(key)
            }}
            // The figure is data: the block is as wide as its share.
            style={{ flexGrow: share }}
            // Never narrower than its name: the bar wraps instead.
            className={`h-auto min-h-12 ${isPhone ? 'min-w-11' : 'min-w-fit'} basis-0 justify-start rounded-sm border border-(--color-text-primary)/8 px-2 py-1.25 text-left ${toChapterToneClasses(chapterIndex)}`}
          >
            {/* One block of two lines at the boards' line height. */}
            <Text
              display="block"
              type="body"
              size="xsm"
              color="inherit"
              weight="semibold"
              className="leading-card-title"
            >
              {!isPhone && (
                <>
                  {name}
                  <br />
                </>
              )}
              <Text
                type="body"
                size="xsm"
                color="inherit"
                weight="medium"
                className="leading-card-title"
              >
                {percent}
              </Text>
            </Text>
          </Button>
        )
      })}
    </HStack>
  )
}
