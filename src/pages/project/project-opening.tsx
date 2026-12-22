import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toVerifiedAtFromRenderedText } from '../../entities/metric/to-verified-at-from-rendered-text'
import { usePlainText } from '../../entities/metric/use-plain-text'
import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import type { ReadyProject } from '../../entities/project/project-query-options'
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
  const kind = [projects.kinds[project.kind], project.organization]
    .filter((part) => part !== '')
    .join(' · ')
  return (
    <Stack direction="horizontal" gap={2} className="w-fit items-baseline">
      <Text
        size="sm"
        weight="semibold"
        color="inherit"
        className={`rounded-xs px-2 py-0.5 ${project.colorToken === 'accent' ? PROJECT_COLOR_CLASSES.teal : PROJECT_COLOR_CLASSES[project.colorToken]}`}
      >
        {kind}
      </Text>
      <Text size="sm" weight="semibold" color="secondary">
        {toProjectWhenText(project, locale, copy.ongoing)}
      </Text>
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
      {verifiedAt !== null && (
        <Text
          size="sm"
          color="secondary"
          display="block"
          className={`mt-3 ${CHAPTER_FADE_CLASSES}`}
        >
          {copy.verifiedOn(
            new Intl.DateTimeFormat(locale, {
              dateStyle: 'medium',
              timeZone: 'UTC',
            }).format(verifiedAt),
          )}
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
