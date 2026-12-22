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
import type {
  StageChapter,
  StageHeadingSize,
} from '../../widgets/stage/stage-chapter'
import { HomeChapterContent } from './home-chapter-content'
import { HomeChapterPreface } from './home-chapter-preface'
import { toBlockFacesFromHome } from './to-block-faces-from-home'
import { toBlockSlabsFromHome } from './to-block-slabs-from-home'

/** The mockup's heading sizes: the opening, disciplines and contacts are the largest. */
const HEADING_SIZES: Record<HomeSection['kind'], StageHeadingSize> = {
  profile: 'large',
  faces: 'large',
  contacts: 'large',
  page: 'medium',
  milestones: 'medium',
  projects: 'small',
}

/**
 * Home as the immersive engine shows it: its chapters and Block from
 * Convex, in a plain Stack (never inside `LayoutContent`, which scrolls and
 * would unpin the scene). Missing while the page or scene is not published;
 * a notice when the copy is a fallback translation (user story 19).
 */
/** Each chapter's spacing and heading on phones (mockup HomeMobile). */
const SECTION_CLASSES = 'linear:px-4 linear:py-8 lg:linear:px-8'
const HEADING_CLASSES =
  'max-lg:leading-section-title max-lg:tracking-section-title'
const LARGE_HEADING_CLASSES = `max-lg:text-3xl ${HEADING_CLASSES}`
const SMALL_HEADING_CLASSES = `max-lg:text-2xl ${HEADING_CLASSES}`
const LINEAR_CLASSES: Record<
  HomeSection['kind'],
  { linearClassName: string; linearHeadingClassName?: string }
> = {
  profile: {
    linearClassName: 'linear:px-4 linear:pt-6 lg:linear:px-8',
  },
  faces: {
    linearClassName: SECTION_CLASSES,
    linearHeadingClassName: LARGE_HEADING_CLASSES,
  },
  projects: {
    linearClassName: SECTION_CLASSES,
    linearHeadingClassName: SMALL_HEADING_CLASSES,
  },
  page: {
    linearClassName: SECTION_CLASSES,
    linearHeadingClassName: SMALL_HEADING_CLASSES,
  },
  milestones: {
    linearClassName: SECTION_CLASSES,
    linearHeadingClassName: SMALL_HEADING_CLASSES,
  },
  contacts: {
    linearClassName: `${SECTION_CLASSES} linear:pb-12`,
    linearHeadingClassName: LARGE_HEADING_CLASSES,
  },
}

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
            ...LINEAR_CLASSES[chapter.section.kind],
            ...(chapter.section.kind === 'profile' && {
              hasParallax: true,
              preface: <HomeChapterPreface section={chapter.section} />,
            }),
            content: <HomeChapterContent chapter={chapter} locale={locale} />,
          }))
        : [],
    [home, locale, toText],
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
    <Stack gap={4}>
      {home.shownLocale !== locale && (
        <TranslationFallbackNotice shownLocale={home.shownLocale} />
      )}
      <Stage
        chapters={chapters}
        faces={faces}
        slabs={slabs}
        blockSettings={home.block}
        linearBlock="after-opening"
      />
    </Stack>
  )
}
