import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { HomeChapter } from '../../entities/home/home-query-options'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type { Locale } from '../../shared/i18n/locale'
import { Ritratto } from '../../shared/ui/ritratto'
import { FADE_CLASSES } from '../../widgets/stage/chapter-entrance'
import { CallsToAction, Contacts, Lead } from './home-chapter-links'
import { FaceCards, PointList, SlabGrid, Timeline } from './home-chapter-lists'

/**
 * Everything a Home chapter shows under its heading, as the mockup sets it:
 * the opening's lead and pill buttons, the disciplines' lead (the Block's
 * faces carry the rest; the cards are for the linear layout), the gallery's
 * link, the AI points, the timeline and the contacts.
 */
export function HomeChapterContent({
  chapter,
  locale,
}: {
  chapter: HomeChapter
  locale: Locale
}) {
  const toText = usePlainText()
  const { section } = chapter
  const body = toText(chapter.body)
  switch (section.kind) {
    case 'profile':
      return (
        <>
          <Lead
            text={body}
            maxWidthClass="max-w-112 max-lg:max-w-[min(12.5rem,calc(100%-7.5rem))]"
          />
          <CallsToAction
            chapter={chapter}
            locale={locale}
            areButtons
            portrait={
              <Stack className="absolute right-3 bottom-full lg:hidden">
                {/* 6.75rem on the board: 8px less keeps it off the title at 390px. */}
                <Ritratto gesture="lavora" heightRem={6.25} />
              </Stack>
            }
          />
        </>
      )
    case 'faces':
      return (
        <>
          <Lead text={body} maxWidthClass="max-w-104 lg:linear:max-w-124" />
          <Stack className="immersive:hidden">
            <FaceCards section={section} locale={locale} />
          </Stack>
        </>
      )
    case 'projects':
      return (
        <>
          <CallsToAction chapter={chapter} locale={locale} areButtons={false} />
          <SlabGrid section={section} locale={locale} />
        </>
      )
    case 'page':
      return (
        <>
          {body !== '' && (
            <Text as="p" color="secondary" className={`my-4 ${FADE_CLASSES}`}>
              {body}
            </Text>
          )}
          <PointList section={section} />
          <CallsToAction chapter={chapter} locale={locale} areButtons={false} />
        </>
      )
    case 'milestones':
      return (
        <>
          <Stack className="mt-6">
            <Timeline section={section} locale={locale} />
          </Stack>
          <CallsToAction chapter={chapter} locale={locale} areButtons={false} />
        </>
      )
    case 'contacts':
      return (
        <>
          <Contacts section={section} />
          <Stack align="center" className="mt-8 lg:hidden">
            <Ritratto gesture="ciao" heightRem={19} />
          </Stack>
        </>
      )
  }
}
