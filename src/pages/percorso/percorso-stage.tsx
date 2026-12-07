import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { Stack } from '@astryxdesign/core/Stack'
import { useMemo } from 'react'

import { usePlainText } from '../../entities/metric/use-plain-text'
import type { PercorsoView } from '../../entities/percorso/percorso-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { TranslationFallbackNotice } from '../../shared/i18n/translation-fallback-notice'
import { useMessages } from '../../shared/i18n/use-messages'
import { Stage } from '../../widgets/stage/stage'
import type { StageChapter } from '../../widgets/stage/stage-chapter'
import {
  PercorsoClosingContent,
  PercorsoMilestoneContent,
  PercorsoOpeningContent,
} from './percorso-chapter-content'
import { PERCORSO_COPY } from './percorso-copy'
import { toBlockFacesFromPercorso } from './to-block-faces-from-percorso'
import { toBlockPosesFromFaceNumbers } from './to-block-poses-from-face-numbers'

/** Every chapter weighs the same: a step is as long as the opening. */
const CHAPTER_SCROLL_SHARE = 1
const OPENING_ID = 'percorso'
const CLOSING_ID = 'competenze'

/**
 * Percorso as the immersive engine shows it: an opening, one chapter per
 * step (each step is a face of the Block) and a close, in a plain Stack
 * (never inside `LayoutContent`, which scrolls and would unpin the scene).
 * Linear layouts stack the same chapters as a vertical timeline. Missing
 * while the Profile or every step is unpublished.
 */
export function PercorsoStage({
  percorso,
  locale,
}: {
  percorso: PercorsoView
  locale: Locale
}) {
  const { percorso: percorsoMessages, metric } = useMessages()
  const toText = usePlainText()
  const chapters = useMemo((): StageChapter[] => {
    if (percorso.status === 'missing') {
      return []
    }
    const copy = PERCORSO_COPY[locale]
    const poses = toBlockPosesFromFaceNumbers(
      percorso.milestones.map((milestone) => milestone.faceNumber),
    )
    return [
      {
        id: OPENING_ID,
        eyebrow: copy.openingEyebrow,
        title: toText(percorso.title),
        scrollShare: CHAPTER_SCROLL_SHARE,
        blockPose: poses.opening,
        content: <PercorsoOpeningContent percorso={percorso} />,
      },
      ...percorso.milestones.map((milestone, milestoneIndex) => ({
        id: milestone.key,
        eyebrow: toText(milestone.faceLabel) || toText(milestone.title),
        title: toText(milestone.title),
        scrollShare: CHAPTER_SCROLL_SHARE,
        blockPose: poses.milestones[milestoneIndex] ?? poses.opening,
        content: (
          <PercorsoMilestoneContent milestone={milestone} locale={locale} />
        ),
      })),
      {
        id: CLOSING_ID,
        eyebrow: copy.closingEyebrow,
        title: copy.closingTitle,
        scrollShare: CHAPTER_SCROLL_SHARE,
        blockPose: poses.closing,
        content: <PercorsoClosingContent percorso={percorso} locale={locale} />,
      },
    ]
  }, [percorso, locale, toText])

  if (percorso.status === 'missing') {
    return (
      <Layout height="auto">
        <LayoutContent padding={8}>
          <EmptyState title={percorsoMessages.emptyTitle} headingLevel={1} />
        </LayoutContent>
      </Layout>
    )
  }
  return (
    <Stack gap={4} paddingInline={8}>
      {percorso.shownLocale !== locale && (
        <TranslationFallbackNotice shownLocale={percorso.shownLocale} />
      )}
      <Stage
        chapters={chapters}
        faces={toBlockFacesFromPercorso(
          percorso.milestones,
          metric.unavailable,
        )}
      />
    </Stack>
  )
}
