import { useSuspenseQuery } from '@tanstack/react-query'

import { percorsoQueryOptions } from '../../entities/percorso/percorso-query-options'
import { useLocale } from '../../shared/i18n/use-locale'
import { PercorsoStage } from './percorso-stage'

/**
 * Percorso: the Profile and the career steps from Convex through the
 * immersive engine. The route loader awaits the query, so the page never
 * renders pending, and a publish reaches the open page live. The shell
 * gives `<main>`.
 */
export function PercorsoPage() {
  const locale = useLocale()
  const { data: percorso } = useSuspenseQuery(percorsoQueryOptions(locale))
  return <PercorsoStage percorso={percorso} locale={locale} />
}
