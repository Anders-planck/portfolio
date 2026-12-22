import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { usePlainText } from '../../entities/metric/use-plain-text'
import { PROJECT_TINT_CLASSES } from '../../entities/project/project-color'
import type { ReadyProject } from '../../entities/project/project-query-options'
import { toProjectKindLabel } from '../../entities/project/to-project-kind-label'
import type { Locale } from '../../shared/i18n/locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { CHAPTER_FADE_CLASSES } from '../../widgets/stage/chapter-entrance'
import { ProjectFigures } from './project-figures'
import { ProjectLinks } from './project-links'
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
      <Stack as="span" direction="horizontal" gap={3} className="inline-flex">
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

/**
 * The opening chapter under the project's title (mockup ProgettoView): the
 * subtitle, where to verify it, then the figures with when they were checked.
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
        className={`mt-4 ${CHAPTER_FADE_CLASSES}`}
      >
        {toText(project.subtitle)}
      </Text>
      <ProjectLinks links={project.links} copy={copy} />
      <ProjectFigures project={project} locale={locale} copy={copy} />
    </>
  )
}
