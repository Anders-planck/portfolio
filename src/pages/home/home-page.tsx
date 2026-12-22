import { useSuspenseQuery } from '@tanstack/react-query'

import { homeQueryOptions } from '../../entities/home/home-query-options'
import { useLocale } from '../../shared/i18n/use-locale'
import { HomeStage } from './home-stage'
import { useOldProjectsAnchor } from './use-old-projects-anchor'

/**
 * Home (resolution 4): driven entirely from Convex through the immersive
 * engine. The route loader awaits the query, so the page never renders
 * pending, and a publish reaches the open page live. The shell gives
 * `<main>`.
 */
export function HomePage() {
  const locale = useLocale()
  const { data: home } = useSuspenseQuery(homeQueryOptions(locale))
  useOldProjectsAnchor(locale)
  return <HomeStage home={home} locale={locale} />
}
