import { useSuspenseQuery } from '@tanstack/react-query'

import { projectQueryOptions } from '../../entities/project/project-query-options'
import { useLocale } from '../../shared/i18n/use-locale'
import { ProjectStage } from './project-stage'

/**
 * A project's page: driven from Convex through the immersive engine. The
 * route loader awaits the query, so the page never renders pending, and a
 * publish reaches the open page live. The shell gives `<main>`.
 */
export function ProjectPage({ projectKey }: { projectKey: string }) {
  const locale = useLocale()
  const { data: project } = useSuspenseQuery(
    projectQueryOptions(projectKey, locale),
  )
  return <ProjectStage project={project} locale={locale} />
}
