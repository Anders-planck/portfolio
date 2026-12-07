import { Banner } from '@astryxdesign/core/Banner'
import { Link } from '@astryxdesign/core/Link'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toVerifiedAtFromRenderedText } from '../../entities/metric/to-verified-at-from-rendered-text'
import { usePlainText } from '../../entities/metric/use-plain-text'
import { toMilestonePeriodText } from '../../entities/milestone/to-milestone-period-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { useMessages } from '../../shared/i18n/use-messages'
import type { ProjectPageCopy } from './project-page-copy'

/** Day-precision date in the page locale, for "verificato il …". */
function toDateText(time: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(time)
}

function ProjectStats({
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
    <MetadataList
      title={copy.statsLabel}
      columns="multi"
      label={{ position: 'top' }}
    >
      {project.stats.map((stat, statIndex) => {
        const verifiedAt = toVerifiedAtFromRenderedText(stat.value)
        return (
          <MetadataListItem
            key={`${toText(stat.label)}#${String(statIndex)}`}
            label={toText(stat.label)}
          >
            <Stack>
              <Text weight="bold">{toText(stat.value)}</Text>
              {verifiedAt !== null && (
                <Text type="supporting" color="secondary">
                  {copy.verifiedOn(toDateText(verifiedAt, locale))}
                </Text>
              )}
            </Stack>
          </MetadataListItem>
        )
      })}
    </MetadataList>
  )
}

function ProjectLinks({
  links,
  copy,
}: {
  links: ReadyProject['links']
  copy: ProjectPageCopy
}) {
  const shown = [
    { name: 'repo', href: links.repo, label: copy.links.repo },
    { name: 'npm', href: links.npm, label: copy.links.npm },
    { name: 'live', href: links.live, label: copy.links.live },
  ].flatMap(({ name, href, label }) =>
    href === null ? [] : [{ name, href, label }],
  )
  if (shown.length === 0) {
    return null
  }
  return (
    <Stack
      as="nav"
      aria-label={copy.links.label}
      direction="horizontal"
      gap={4}
      className="flex-wrap"
    >
      {shown.map(({ name, href, label }) => (
        <Link key={name} href={href} hasUnderline>
          {label}
        </Link>
      ))}
    </Stack>
  )
}

/**
 * The opening chapter under the project's title: kind, stage and period,
 * the subtitle, the reserved notice when it applies, the "In breve" figures
 * with when they were checked, the repository / npm / live links and the
 * project's place among the shown ones ("n / N").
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
  const { projects } = useMessages()
  const toText = usePlainText()
  const period = toMilestonePeriodText(project, locale, copy.ongoing)
  const context = [
    projects.kinds[project.kind],
    projects.stages[project.stage],
    project.organization,
    period,
  ].filter((part) => part !== '')
  return (
    <Stack gap={5}>
      <Text type="label" color="secondary">
        {context.join(' · ')}
      </Text>
      {project.isReserved && (
        <Banner
          status="info"
          title={copy.reservedNotice.title}
          description={copy.reservedNotice.description}
        />
      )}
      <Text type="large" as="p">
        {toText(project.subtitle)}
      </Text>
      {project.stats.length > 0 && (
        <ProjectStats project={project} locale={locale} copy={copy} />
      )}
      <ProjectLinks links={project.links} copy={copy} />
      <Text type="code" color="secondary">
        {copy.position(
          String(project.position.index),
          String(project.position.total),
        )}
      </Text>
    </Stack>
  )
}
