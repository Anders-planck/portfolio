import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { List, ListItem } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import type { ProjectPageCopy } from './project-page-copy'

/** The chapter copy of a project page under each chapter's heading. */

export function ProblemContent({ project }: { project: ReadyProject }) {
  const toText = usePlainText()
  const problem = toText(project.problem)
  return problem === '' ? null : (
    <Text type="large" as="p">
      {problem}
    </Text>
  )
}

export function ArchitectureContent({ project }: { project: ReadyProject }) {
  const toText = usePlainText()
  const note = toText(project.architectureNote)
  return (
    <Stack gap={4}>
      <List listStyle="decimal" density="compact">
        {project.architecture.map((step, stepIndex) => (
          <ListItem
            key={`${toText(step.title)}#${String(stepIndex)}`}
            label={
              <Text weight={step.isEmphasis ? 'bold' : 'medium'}>
                {toText(step.title)}
              </Text>
            }
            description={toText(step.detail)}
          />
        ))}
      </List>
      {note !== '' && (
        <Text as="p" color="secondary">
          {note}
        </Text>
      )}
    </Stack>
  )
}

export function AiContent({
  project,
  copy,
}: {
  project: ReadyProject
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  const product =
    project.aiProduct === null
      ? copy.aiProductReserved
      : toText(project.aiProduct)
  return (
    <Stack gap={5}>
      <Stack gap={1}>
        <Heading level={3}>{copy.aiInProduct}</Heading>
        <Text as="p">{product}</Text>
      </Stack>
      <Stack gap={1}>
        <Heading level={3}>{copy.aiInDevelopment}</Heading>
        <Text as="p">{toText(project.aiDev)}</Text>
      </Stack>
    </Stack>
  )
}

export function LimitsContent({
  project,
  copy,
}: {
  project: ReadyProject
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  const learned = toText(project.learned)
  return (
    <Stack gap={5}>
      <List density="compact" listStyle="disc">
        {project.limits.map((limit, limitIndex) => (
          <ListItem
            key={`${toText(limit)}#${String(limitIndex)}`}
            label={toText(limit)}
          />
        ))}
      </List>
      {learned !== '' && (
        <Stack gap={1}>
          <Heading level={3}>{copy.learned}</Heading>
          <Text as="p">{learned}</Text>
        </Stack>
      )}
    </Stack>
  )
}

export function NextContent({
  project,
  locale,
  copy,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  const { previous, next } = project
  return (
    <Stack gap={4}>
      {next !== null && (
        <Stack gap={2}>
          <Text as="p" type="large">
            {toText(next.subtitle)}
          </Text>
          <Link
            href={toPathnameInLocale(`/lavori/${next.key}`, locale)}
            data-cursor={copy.nextProject}
          >
            {copy.openNext(toText(next.title))}
          </Link>
        </Stack>
      )}
      <Stack direction="horizontal" gap={4} className="flex-wrap">
        {previous !== null && (
          <Link href={toPathnameInLocale(`/lavori/${previous.key}`, locale)}>
            {`${copy.previousProject}: ${toText(previous.title)}`}
          </Link>
        )}
        <Link href={toPathnameInLocale('/lavori', locale)}>{copy.allWork}</Link>
      </Stack>
    </Stack>
  )
}
