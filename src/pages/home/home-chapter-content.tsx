import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { HomeChapter } from '../../entities/home/home-query-options'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type { Locale } from '../../shared/i18n/locale'
import { FADE_CLASSES } from './home-chapter-entrance'
import { CallsToAction, Contacts, Lead } from './home-chapter-links'
import {
  FaceCards,
  FaceList,
  PointList,
  SlabGrid,
  Timeline,
} from './home-chapter-lists'

/**
 * Everything a Home chapter shows under its heading, as the mockup sets it:
 * the opening's lead and pill buttons, the disciplines' lead (the Block's
 * faces carry the rest; the list is for the linear layout), the gallery's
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
          <Lead text={body} maxWidthClass="max-w-112" />
          <CallsToAction chapter={chapter} locale={locale} areButtons />
        </>
      )
    case 'faces':
      return (
        <>
          <Lead text={body} maxWidthClass="max-w-104" />
          <Stack className="immersive:hidden max-lg:hidden">
            <Stack className="mt-6">
              <FaceList section={section} locale={locale} />
            </Stack>
          </Stack>
          <Stack className="immersive:hidden lg:hidden">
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
      return <Contacts section={section} />
  }
}
