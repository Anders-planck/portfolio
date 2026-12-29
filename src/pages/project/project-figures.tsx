import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toVerifiedAtFromRenderedText } from '../../entities/metric/to-verified-at-from-rendered-text'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { Ritratto } from '../../shared/ui/ritratto'
import {
  CHAPTER_FADE_CLASSES,
  toUpClasses,
} from '../../widgets/stage/chapter-entrance'
import type { ProjectPageCopy } from './project-page-copy'

/** When the newest of the figures was checked; null when none is a metric. */
function toLatestVerifiedAt(stats: ReadyProject['stats']): number | null {
  const times = stats.flatMap(
    (stat) => toVerifiedAtFromRenderedText(stat.value) ?? [],
  )
  return times.length === 0 ? null : Math.max(...times)
}

const isNumber = (stat: ReadyProject['stats'][number]) =>
  toVerifiedAtFromRenderedText(stat.value) !== null

/**
 * The figures with the first number (a metric with a reading) leading; none
 * when no figure is a number: words are never shown at figure size.
 */
function toNumberLed(stats: ReadyProject['stats']): ReadyProject['stats'] {
  const lead = stats.find(isNumber)
  return lead === undefined
    ? []
    : [lead, ...stats.filter((stat) => stat !== lead)]
}

/** "Fonte: …, al 23 nov 2026.", or whichever half is known. */
function toSourceLine({
  source,
  date,
  copy,
}: {
  source: string
  date: string
  copy: ProjectPageCopy
}) {
  if (source === '') {
    return date === '' ? '' : copy.verifiedOn(date)
  }
  return date === '' ? `${source}.` : copy.sourceOn(source, date)
}

/** The first figure large, the others three to a row under it. */
function FiguresCard({
  figures,
  label,
}: {
  figures: readonly { label: string; value: string }[]
  label: string
}) {
  const [lead, ...rest] = figures
  if (lead === undefined) {
    return null
  }
  return (
    <Stack
      as="dl"
      aria-label={label}
      className={`mt-8 grid grid-cols-3 gap-5 rounded-lg bg-surface p-6 immersive:tight-stage:mt-5 immersive:tight-stage:p-4 max-lg:mt-6 max-lg:grid-cols-1 max-lg:gap-0 max-lg:px-5 max-lg:pt-5 max-lg:pb-2 ${toUpClasses('stats', 0)} max-lg:entrance-delay-0`}
    >
      <Stack
        direction="horizontal"
        gap={4}
        className={`relative col-span-3 items-baseline ${rest.length > 0 ? 'border-b border-border pb-5' : ''} max-lg:col-span-1 max-lg:flex-col max-lg:items-start max-lg:gap-0 max-lg:border-b-0 max-lg:pb-4 min-[360px]:max-lg:pr-32`}
      >
        <Stack as="dd" className="m-0">
          <Text className="text-5xl leading-none font-extrabold tracking-figure max-lg:leading-section-title">
            {lead.value}
          </Text>
        </Stack>
        <Stack as="dt">
          <Text color="secondary">{lead.label}</Text>
          {/* On the row's edge (the row is its frame): a `dl` holds only its terms. */}
          <Stack className="absolute right-0 bottom-0 hidden immersive:flex">
            <Ritratto gesture="numeri" heightRem={8.25} />
          </Stack>
          {/* Under 360px the figure leaves it no room: not drawn. */}
          <Stack className="absolute right-0 bottom-0 max-[359px]:hidden lg:hidden">
            <Ritratto gesture="numeri" heightRem={7.25} />
          </Stack>
        </Stack>
      </Stack>
      {rest.map((figure, figureIndex) => (
        <Stack
          key={`${figure.label}#${String(figureIndex)}`}
          gap={0}
          className="flex-col-reverse justify-end max-lg:flex-row max-lg:items-baseline max-lg:justify-between max-lg:gap-4 max-lg:border-t max-lg:border-border max-lg:py-3"
        >
          <Stack as="dt">
            <Text size="sm" color="secondary" className="max-lg:text-base">
              {figure.label}
            </Text>
          </Stack>
          <Stack as="dd" className="m-0">
            <Text
              size="xl"
              weight="bold"
              hasTabularNumbers
              className="leading-figure whitespace-nowrap max-lg:text-lg max-lg:leading-normal"
            >
              {figure.value}
            </Text>
          </Stack>
        </Stack>
      ))}
    </Stack>
  )
}

/** The project's figures and where they come from. */
export function ProjectFigures({
  project,
  locale,
  copy,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  const verifiedAt = toLatestVerifiedAt(project.stats)
  const date =
    verifiedAt === null
      ? ''
      : new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
          timeZone: 'UTC',
        }).format(verifiedAt)
  const sourceLine = toSourceLine({
    source: toText(project.sourceText),
    date,
    copy,
  })
  const stats = toNumberLed(project.stats)
  return stats.length === 0 ? null : (
    <>
      <FiguresCard
        label={copy.statsLabel}
        figures={stats.map((stat) => ({
          label: toText(stat.label),
          value: toText(stat.value),
        }))}
      />
      {sourceLine !== '' && (
        <Text
          size="sm"
          color="secondary"
          display="block"
          className={`mt-3 ${CHAPTER_FADE_CLASSES}`}
        >
          {sourceLine}
        </Text>
      )}
    </>
  )
}
