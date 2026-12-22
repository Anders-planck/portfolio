import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toVerifiedAtFromRenderedText } from '../../entities/metric/to-verified-at-from-rendered-text'
import { usePlainText } from '../../entities/metric/use-plain-text'
import { PROJECT_TINT_CLASSES } from '../../entities/project/project-color'
import type { ReadyProject } from '../../entities/project/project-query-options'
import { toProjectKindLabel } from '../../entities/project/to-project-kind-label'
import type { Locale } from '../../shared/i18n/locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { CHAPTER_FADE_CLASSES } from '../../widgets/stage/chapter-entrance'
import { ChapterStats } from '../../widgets/stage/chapter-stats'
import type { ProjectPageCopy } from './project-page-copy'
import { toProjectWhenText } from './to-project-when-text'

/** What stands above the project's title: its kind, and when it was made. */
export function ProjectTag({
  project,
  locale,
  copy,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
}) {
  const { projects } = useMessages()
  const toText = usePlainText()
  const kind = toProjectKindLabel(
    projects.kinds[project.kind],
    project.organization,
  )
  // The accent slab's page wears teal, unless the tag has its own colour.
  const slabTint = project.colorToken === 'accent' ? 'teal' : project.colorToken
  const tint = project.tagColorToken === '' ? slabTint : project.tagColorToken
  return (
    <Stack gap={0} className="block">
      <Stack as="span" direction="horizontal" gap={2} className="inline-flex">
        <Text
          size="sm"
          weight="semibold"
          color="inherit"
          className={`rounded-xs px-2 py-0.5 ${PROJECT_TINT_CLASSES[tint]}`}
        >
          {kind}
        </Text>
        <Text size="sm" weight="semibold" color="secondary">
          {toText(project.whenText) ||
            toProjectWhenText(project, locale, copy.ongoing)}
        </Text>
      </Stack>
    </Stack>
  )
}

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
    return copy.verifiedOn(date)
  }
  return date === '' ? `${source}.` : copy.sourceOn(source, date)
}

function ProjectFigures({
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
  const source = toText(project.sourceText)
  const date =
    verifiedAt === null
      ? ''
      : new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
          timeZone: 'UTC',
        }).format(verifiedAt)
  if (project.stats.length === 0) {
    return null
  }
  return (
    <>
      <ChapterStats
        label={copy.statsLabel}
        stats={project.stats.map((stat) => ({
          label: toText(stat.label),
          value: toText(stat.value),
        }))}
      />
      {(source !== '' || date !== '') && (
        <Text
          size="sm"
          color="secondary"
          display="block"
          className={`mt-3 ${CHAPTER_FADE_CLASSES}`}
        >
          {toSourceLine({ source, date, copy })}
        </Text>
      )}
    </>
  )
}

/** The repository, npm and live addresses, and "n / N" (resolution 6). */
function ProjectFootnote({
  project,
  copy,
}: {
  project: ReadyProject
  copy: ProjectPageCopy
}) {
  const { links, position } = project
  const shown = [
    { name: 'repo', href: links.repo, label: copy.links.repo },
    { name: 'npm', href: links.npm, label: copy.links.npm },
    { name: 'live', href: links.live, label: copy.links.live },
  ].flatMap(({ name, href, label }) =>
    href === null ? [] : [{ name, href, label }],
  )
  return (
    <Stack
      direction="horizontal"
      gap={4}
      className={`mt-4 flex-wrap items-baseline ${CHAPTER_FADE_CLASSES}`}
    >
      <Text type="code" size="sm" color="secondary">
        {copy.position(String(position.index), String(position.total))}
      </Text>
      {shown.length > 0 && (
        <Stack
          as="nav"
          aria-label={copy.links.label}
          direction="horizontal"
          gap={4}
        >
          {shown.map(({ name, href, label }) => (
            <Link key={name} href={href} hasUnderline>
              <Text size="sm">{label}</Text>
            </Link>
          ))}
        </Stack>
      )}
    </Stack>
  )
}

/**
 * The opening chapter under the project's title (mockup ProgettoView): the
 * subtitle, the figures with when they were checked, then the links and the
 * project's place.
 */
export function ProjectOpening({
  project,
  locale,
  copy,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  return (
    <>
      <Text
        as="p"
        size="lg"
        color="secondary"
        display="block"
        className={`mt-5 ${CHAPTER_FADE_CLASSES}`}
      >
        {toText(project.subtitle)}
      </Text>
      <ProjectFigures project={project} locale={locale} copy={copy} />
      <ProjectFootnote project={project} copy={copy} />
    </>
  )
}
