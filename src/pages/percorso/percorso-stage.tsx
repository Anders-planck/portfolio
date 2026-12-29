import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { Stack } from '@astryxdesign/core/Stack'
import { useMemo } from 'react'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import { toChapterShortName } from '../../entities/chapter/to-chapter-short-name'
import { usePlainText } from '../../entities/metric/use-plain-text'
import { toMilestonePeriodText } from '../../entities/milestone/to-milestone-period-text'
import type { PercorsoView } from '../../entities/percorso/percorso-query-options'
import { toPageBlockPoses } from '../../features/block/to-page-block-poses'
import type { Locale } from '../../shared/i18n/locale'
import { TranslationFallbackNotice } from '../../shared/i18n/translation-fallback-notice'
import { useMessages } from '../../shared/i18n/use-messages'
import { Ritratto, type RitrattoGesture } from '../../shared/ui/ritratto'
import { Stage } from '../../widgets/stage/stage'
import {
  PHONE_HEADING_CLASSES,
  type StageChapter,
} from '../../widgets/stage/stage-chapter'
import {
  PercorsoClosingContent,
  PercorsoMilestoneContent,
  PercorsoOpeningContent,
  PercorsoYear,
} from './percorso-chapter-content'
import { PERCORSO_COPY } from './percorso-copy'
import { toBlockFacesFromPercorso } from './to-block-faces-from-percorso'

interface Portrait {
  gesture: RitrattoGesture
  heightRem: number
}

/** The steps' gestures in turn (board Percorso, `fai.py`). */
const STEP_PORTRAITS: readonly [Portrait, ...Portrait[]] = [
  { gesture: 'lavora', heightRem: 17 },
  { gesture: 'scrive', heightRem: 17 },
  { gesture: 'legge', heightRem: 18 },
  { gesture: 'numeri', heightRem: 17 },
]

/**
 * The portrait at the frame's start, on its bottom edge: the map at the
 * opening, a gesture a step, pointing on at the closing.
 */
const toPercorsoPortraits =
  (chapterCount: number) => (chapterIndex: number) => {
    const { gesture, heightRem } =
      chapterIndex === 0
        ? { gesture: 'mappa' as const, heightRem: 16 }
        : chapterIndex === chapterCount - 1
          ? { gesture: 'indica' as const, heightRem: 22 }
          : (STEP_PORTRAITS[(chapterIndex - 1) % STEP_PORTRAITS.length] ??
            STEP_PORTRAITS[0])
    return (
      <Stack className="absolute bottom-0 left-frame">
        <Ritratto key={gesture} gesture={gesture} heightRem={heightRem} />
      </Stack>
    )
  }
/** Every chapter weighs the same: a step is as long as the opening. */
const CHAPTER_SCROLL_SHARE = 1
const OPENING_ID = 'percorso'
const CLOSING_ID = 'competenze'

/*
 * Under 1024px (mockup PercorsoMobile): no Block, and the steps
 * hang from one line.
 */
const OPENING_PHONE_CLASSES = {
  phoneClassName: 'max-lg:px-4 max-lg:py-8',
  phoneHeadingClassName: `max-lg:text-3xl ${PHONE_HEADING_CLASSES}`,
}
const CLOSING_PHONE_CLASSES = {
  phoneClassName: 'max-lg:px-4 max-lg:pt-8 max-lg:pb-12',
  phoneHeadingClassName: `max-lg:text-3xl ${PHONE_HEADING_CLASSES}`,
}

function toStepPhoneClasses(stepIndex: number, stepCount: number) {
  const start = stepIndex === 0 ? 'max-lg:mt-8' : ''
  const end = stepIndex === stepCount - 1 ? 'max-lg:mb-8' : 'max-lg:pb-12'
  return {
    phoneClassName: `max-lg:mx-4 max-lg:border-l-2 max-lg:border-accent-bg max-lg:pl-5 ${start} ${end}`,
    phoneHeadingClassName:
      'max-lg:text-2xl max-lg:leading-section-title max-lg:tracking-step-title',
  }
}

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
    // The mockup's order: the steps as their faces come round the Block.
    const steps = [...percorso.milestones].sort(
      (first, second) => first.faceNumber - second.faceNumber,
    )
    const poses = toPageBlockPoses(steps.map((step) => step.faceNumber - 1))
    const eyebrow = (chapterNumber: number, name: string) =>
      `${toChapterNumber(chapterNumber)} · ${name}`
    return [
      {
        id: OPENING_ID,
        ...OPENING_PHONE_CLASSES,
        eyebrow: copy.openingEyebrow,
        eyebrowText: copy.openingEyebrow,
        indexLabel: toChapterShortName({
          eyebrow: copy.openingEyebrow,
          indexLabel: toText(percorso.openingIndexLabel),
        }),
        title: toText(percorso.title),
        scrollShare: CHAPTER_SCROLL_SHARE,
        blockPose: poses.opening,
        hasParallax: true,
        content: <PercorsoOpeningContent percorso={percorso} locale={locale} />,
      },
      ...steps.map((step, stepIndex) => ({
        id: step.key,
        ...toStepPhoneClasses(stepIndex, steps.length),
        eyebrow: toText(step.faceLabel) || toText(step.title),
        indexLabel: toChapterShortName({
          eyebrow: toText(step.faceLabel) || toText(step.title),
          indexLabel: toText(step.indexLabel),
        }),
        eyebrowText: eyebrow(
          stepIndex + 1,
          toMilestonePeriodText(step, locale, copy.ongoing),
        ),
        kicker: <PercorsoYear year={step.startedOn.year} />,
        headingSize: 'small' as const,
        title: toText(step.percorsoTitle) || toText(step.title),
        scrollShare: CHAPTER_SCROLL_SHARE,
        blockPose: poses.chapters[stepIndex] ?? poses.opening,
        content: <PercorsoMilestoneContent milestone={step} />,
      })),
      {
        id: CLOSING_ID,
        ...CLOSING_PHONE_CLASSES,
        eyebrow: copy.closingEyebrow,
        eyebrowText: eyebrow(steps.length + 1, copy.closingEyebrow),
        indexLabel: toChapterShortName({
          eyebrow: copy.closingEyebrow,
          indexLabel: toText(percorso.closingIndexLabel),
        }),
        headingSize: 'small',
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
    <Stack gap={4} className="lg:px-frame immersive:relative immersive:px-0">
      {percorso.shownLocale !== locale && (
        <TranslationFallbackNotice shownLocale={percorso.shownLocale} />
      )}
      <Stage
        phoneBlock="none"
        isPage
        chapters={chapters}
        faces={toBlockFacesFromPercorso(
          percorso.milestones,
          metric.unavailable,
        )}
        renderPortrait={toPercorsoPortraits(chapters.length)}
      />
    </Stack>
  )
}
