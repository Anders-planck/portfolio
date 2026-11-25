import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { Stack } from '@astryxdesign/core/Stack'
import { useMemo } from 'react'

import type { HomeView } from '../../entities/home/home-query-options'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type { Locale } from '../../shared/i18n/locale'
import { TranslationFallbackNotice } from '../../shared/i18n/translation-fallback-notice'
import { useMessages } from '../../shared/i18n/use-messages'
import { Stage } from '../../widgets/stage/stage'
import type { StageChapter } from '../../widgets/stage/stage-chapter'
import { HomeChapterContent } from './home-chapter-content'
import { toBlockFacesFromHome } from './to-block-faces-from-home'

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
            title: toText(chapter.title),
            scrollShare: chapter.scrollShare,
            blockPose: chapter.blockPose,
            content: <HomeChapterContent chapter={chapter} locale={locale} />,
          }))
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
    <Stack gap={4} paddingInline={8}>
      {home.shownLocale !== locale && (
        <TranslationFallbackNotice shownLocale={home.shownLocale} />
      )}
      <Stage chapters={chapters} faces={faces} blockSettings={home.block} />
    </Stack>
  )
}
