import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { usePlainText } from '../../entities/metric/use-plain-text'
import type {
  PercorsoMilestone,
  ReadyPercorso,
} from '../../entities/percorso/percorso-query-options'
import { useMotionSettings } from '../../features/motion/use-motion-settings'
import type { Locale } from '../../shared/i18n/locale'
import { toCtaHref } from '../../shared/i18n/to-cta-href'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import { Ritratto } from '../../shared/ui/ritratto'
import { WORK_PATH } from '../../widgets/site-shell/site-sections'
import { ChapterCall } from '../../widgets/stage/chapter-call'
import {
  CHAPTER_FADE_CLASSES,
  toUpClasses,
} from '../../widgets/stage/chapter-entrance'
import { ChapterStats } from '../../widgets/stage/chapter-stats'
import { PERCORSO_COPY } from './percorso-copy'

/** The opening chapter under its heading: the lead and the stats. */
export function PercorsoOpeningContent({
  percorso,
  locale,
}: {
  percorso: ReadyPercorso
  locale: Locale
}) {
  const toText = usePlainText()
  const lead = toText(percorso.lead)
  return (
    <>
      {lead !== '' && (
        <Text
          as="p"
          size="lg"
          color="secondary"
          display="block"
          // On a phone the lead narrows beside the portrait (board PercorsoMobile).
          className={`mt-5 max-lg:max-w-[min(12.5rem,calc(100%-8.5rem))] ${CHAPTER_FADE_CLASSES}`}
        >
          {/*
           * Two runs, not one with an appended span: each layout then shapes
           * its sentence as one piece of text (mockup Percorso to the pixel).
           */}
          <Text type="inherit" color="inherit" className="immersive:hidden">
            {lead}
          </Text>
          <Text
            type="inherit"
            color="inherit"
            className="hidden immersive:inline"
          >
            {/* In the lead's language, which may be the fallback one. */}
            {`${lead} ${toMessagesFromLocale(percorso.shownLocale).percorso.blockHint}`}
          </Text>
        </Text>
      )}
      {percorso.stats.length > 0 && (
        <Stack className="relative">
          {/* The stats' own top margin is 1.5rem: the portrait rests on them. */}
          <Stack className="absolute top-6 right-3 -translate-y-full lg:hidden">
            <Ritratto gesture="mappa" heightRem={8} />
          </Stack>
          <ChapterStats
            label={PERCORSO_COPY[locale].statsLabel}
            stats={percorso.stats.map((stat) => ({
              label: toText(stat.label),
              value: toText(stat.value),
            }))}
          />
        </Stack>
      )}
    </>
  )
}

/** The year a step began, large and pale above its heading (decoration). */
export function PercorsoYear({ year }: { year: number }) {
  const { isTitleLinesOn } = useMotionSettings().knobs
  // The clip's padding is in ems of the year, as in the mockup's `.line`.
  return (
    <Stack
      aria-hidden="true"
      data-decoration="year"
      className="line-clip mt-2 text-year"
    >
      <Text
        as="span"
        display="block"
        className={`text-year leading-year font-extrabold tracking-year text-(--color-border-emphasized) lg:linear:text-secondary ${isTitleLinesOn ? 'immersive:group-data-[active=true]:animate-rise max-lg:motion-safe:animate-rise' : ''}`}
      >
        {String(year)}
      </Text>
    </Stack>
  )
}

/** A dash before each thing done. */
const BULLET_MARK = '—'

/**
 * One step under its heading (its role): a line, what was done and the
 * technologies.
 */
export function PercorsoMilestoneContent({
  milestone,
}: {
  milestone: PercorsoMilestone
}) {
  const toText = usePlainText()
  const note = toText(milestone.note)
  return (
    <>
      {note !== '' && (
        <Text
          as="p"
          size="lg"
          color="secondary"
          display="block"
          className={`mt-2 mb-4 ${CHAPTER_FADE_CLASSES}`}
        >
          {note}
        </Text>
      )}
      {milestone.bullets.length > 0 && (
        <Stack as="ul" gap={2} className="list-none p-0">
          {milestone.bullets.map((bullet, bulletIndex) => (
            <Stack
              as="li"
              key={`${toText(bullet)}#${String(bulletIndex)}`}
              direction="horizontal"
              gap={3}
              className={toUpClasses('bullets', bulletIndex)}
            >
              <Text color="secondary" aria-hidden="true">
                {BULLET_MARK}
              </Text>
              <Text>{toText(bullet)}</Text>
            </Stack>
          ))}
        </Stack>
      )}
      {milestone.tags.length > 0 && (
        <Stack
          direction="horizontal"
          gap={2}
          className={`mt-4 flex-wrap ${CHAPTER_FADE_CLASSES}`}
        >
          {milestone.tags.map((tag, tagIndex) => (
            <Text
              key={`${toText(tag)}#${String(tagIndex)}`}
              size="sm"
              className="rounded-xs bg-neutral px-2 py-hairline"
            >
              {toText(tag)}
            </Text>
          ))}
        </Stack>
      )}
    </>
  )
}

/** The closing chapter under its heading: skills, languages and the way on. */
export function PercorsoClosingContent({
  percorso,
  locale,
}: {
  percorso: ReadyPercorso
  locale: Locale
}) {
  const toText = usePlainText()
  const copy = PERCORSO_COPY[locale]
  const languages = toText(percorso.languages)
  return (
    <>
      <Grid
        columns={3}
        gap={3}
        className="mt-5 max-lg:grid-cols-1 max-lg:gap-2"
      >
        {(['frontend', 'backend', 'infra'] as const).map((area, areaIndex) => (
          <Stack
            key={area}
            gap={1}
            padding={4}
            className={`rounded-lg bg-surface ${toUpClasses('skills', areaIndex)}`}
          >
            <Text weight="bold">{copy.skills[area]}</Text>
            <Text size="sm" color="secondary">
              {toText(percorso.skills[area])}
            </Text>
          </Stack>
        ))}
      </Grid>
      {languages !== '' && (
        <Text
          as="p"
          color="secondary"
          display="block"
          className={`mt-4 mb-6 ${CHAPTER_FADE_CLASSES}`}
        >
          {languages}
        </Text>
      )}
      <ChapterCall
        href={toCtaHref(WORK_PATH, locale)}
        label={copy.workLink}
        cursorLabel={copy.cursorOpen}
        isWideOnPhones
      />
    </>
  )
}
