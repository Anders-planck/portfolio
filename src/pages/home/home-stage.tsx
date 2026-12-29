import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { Stack } from '@astryxdesign/core/Stack'
import { useMemo } from 'react'

import type {
  HomeSection,
  HomeView,
} from '../../entities/home/home-query-options'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type { Locale } from '../../shared/i18n/locale'
import { TranslationFallbackNotice } from '../../shared/i18n/translation-fallback-notice'
import { useMessages } from '../../shared/i18n/use-messages'
import { Stage } from '../../widgets/stage/stage'
import {
  PHONE_HEADING_CLASSES,
  type StageChapter,
  type StageHeadingSize,
} from '../../widgets/stage/stage-chapter'
import { HomeChapterContent } from './home-chapter-content'
import { HomeChapterPreface } from './home-chapter-preface'
import { toBlockFacesFromHome } from './to-block-faces-from-home'
import { toBlockSlabsFromHome } from './to-block-slabs-from-home'
import { useHomePortrait } from './use-home-portrait'

/** The mockup's heading sizes: the opening, disciplines and contacts are the largest. */
const HEADING_SIZES: Record<HomeSection['kind'], StageHeadingSize> = {
  profile: 'large',
  faces: 'large',
  contacts: 'large',
  page: 'medium',
  milestones: 'medium',
  projects: 'small',
}

/** Each chapter's spacing and heading on phones (mockup HomeMobile). */
const SECTION_CLASSES = 'max-lg:px-4 max-lg:py-8'
const LARGE_HEADING_CLASSES = `max-lg:text-3xl ${PHONE_HEADING_CLASSES}`
const SMALL_HEADING_CLASSES = `max-lg:text-2xl ${PHONE_HEADING_CLASSES}`
const PHONE_CLASSES: Record<
  HomeSection['kind'],
  { phoneClassName: string; phoneHeadingClassName?: string }
> = {
  profile: {
    phoneClassName: 'max-lg:px-4 max-lg:pt-6',
  },
  faces: {
    phoneClassName: SECTION_CLASSES,
    phoneHeadingClassName: LARGE_HEADING_CLASSES,
  },
  projects: {
    phoneClassName: SECTION_CLASSES,
    phoneHeadingClassName: SMALL_HEADING_CLASSES,
  },
  page: {
    phoneClassName: SECTION_CLASSES,
    phoneHeadingClassName: SMALL_HEADING_CLASSES,
  },
  milestones: {
    phoneClassName: SECTION_CLASSES,
    phoneHeadingClassName: SMALL_HEADING_CLASSES,
  },
  contacts: {
    phoneClassName: `${SECTION_CLASSES} max-lg:pb-12`,
    phoneHeadingClassName: LARGE_HEADING_CLASSES,
  },
}

/**
 * From 1024px the linear layout follows board HomeLineare: each chapter padded
 * 3rem above and below, its heading 4xl. The opening's text joins the Stage's
 * grid, its column beside the Block (`stage.tsx`), so its section and the two
 * wrappers ChapterSection puts around the text leave no box of their own.
 */
const LINEAR_CHAPTER_CLASSES = 'lg:linear:col-span-full lg:linear:py-12'
const LINEAR_OPENING_CLASSES =
  'lg:linear:contents lg:linear:[&>:first-child]:contents lg:linear:[&>:first-child>:first-child]:contents'
const LINEAR_HEADING_CLASSES =
  'lg:linear:text-4xl lg:linear:leading-none lg:linear:tracking-section-title'

/**
 * Home as the immersive engine shows it: its chapters and Block from
 * Convex, in a plain Stack (never inside `LayoutContent`, which scrolls and
 * would unpin the scene). Missing while the page or scene is not published;
 * a notice when the copy is a fallback translation (user story 19).
 */
export function HomeStage({
  home,
  locale,
}: {
  home: HomeView
  locale: Locale
}) {
  const { home: homeCopy, metric } = useMessages()
  const toText = usePlainText()
  const faces =
    home.status === 'ready'
      ? toBlockFacesFromHome(home.faces, metric.unavailable)
      : null
  const chapters = useMemo(
    (): StageChapter[] =>
      home.status === 'ready'
        ? home.chapters.map((chapter) => ({
            id: chapter.key,
            eyebrow: toText(chapter.eyebrow),
            indexLabel: toText(chapter.indexLabel),
            title: toText(chapter.title),
            scrollShare: chapter.scrollShare,
            blockPose: chapter.blockPose,
            headingSize: HEADING_SIZES[chapter.section.kind],
            ...PHONE_CLASSES[chapter.section.kind],
            ...(chapter.section.kind === 'profile'
              ? {
                  hasParallax: true,
                  preface: <HomeChapterPreface section={chapter.section} />,
                  linearClassName: LINEAR_OPENING_CLASSES,
                }
              : {
                  linearClassName: LINEAR_CHAPTER_CLASSES,
                  headingClassName: LINEAR_HEADING_CLASSES,
                }),
            content: <HomeChapterContent chapter={chapter} locale={locale} />,
          }))
        : [],
    [home, locale, toText],
  )

  const renderPortrait = useHomePortrait(
    useMemo(
      () =>
        home.status === 'ready'
          ? home.chapters.map((chapter) => chapter.section.kind)
          : [],
      [home],
    ),
  )

  const slabs = useMemo(
    () =>
      home.status === 'ready'
        ? toBlockSlabsFromHome(home.chapters, locale, toText)
        : [],
    [home, locale, toText],
  )

  if (home.status === 'missing' || faces === null) {
    return (
      <Layout height="auto">
        <LayoutContent padding={8}>
          <EmptyState title={homeCopy.emptyTitle} headingLevel={1} />
        </LayoutContent>
      </Layout>
    )
  }
  return (
    <Stack gap={4} className="lg:px-frame immersive:relative immersive:px-0">
      {home.shownLocale !== locale && (
        <TranslationFallbackNotice shownLocale={home.shownLocale} />
      )}
      <Stage
        chapters={chapters}
        faces={faces}
        slabs={slabs}
        blockSettings={home.block}
        phoneBlock="after-opening"
        renderPortrait={renderPortrait}
      />
    </Stack>
  )
}
