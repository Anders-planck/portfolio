import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toVerifiedAtFromRenderedText } from '../../entities/metric/to-verified-at-from-rendered-text'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import type { Locale } from '../../shared/i18n/locale'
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
      className={`mt-8 grid grid-cols-3 gap-5 rounded-lg bg-surface p-6 ${toUpClasses('stats', 0)}`}
    >
      <Stack
        direction="horizontal"
        gap={4}
        className={`col-span-3 flex-row-reverse items-baseline justify-end ${rest.length === 0 ? '' : 'border-b border-border pb-5'}`}
      >
        <Stack as="dt">
          <Text color="secondary">{lead.label}</Text>
        </Stack>
        <Stack as="dd" className="m-0">
          <Text className="text-5xl leading-none font-extrabold tracking-figure">
            {lead.value}
          </Text>
        </Stack>
      </Stack>
      {rest.map((figure, figureIndex) => (
        <Stack
          key={`${figure.label}#${String(figureIndex)}`}
          gap={0}
          className="flex-col-reverse justify-end"
        >
          <Stack as="dt">
            <Text size="sm" color="secondary">
              {figure.label}
            </Text>
          </Stack>
          <Stack as="dd" className="m-0">
            <Text
              size="xl"
              weight="bold"
              hasTabularNumbers
              className="whitespace-nowrap"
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
  return project.stats.length === 0 ? null : (
    <>
      <FiguresCard
        label={copy.statsLabel}
        figures={project.stats.map((stat) => ({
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
