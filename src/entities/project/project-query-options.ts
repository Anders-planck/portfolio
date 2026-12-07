import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toFallbackLocales } from '../../shared/i18n/pick-translation'

/** One slab of Lavori: a shown project. */
export type ProjectCard = FunctionReturnType<
  typeof api.projects.listPublished
>[number]

/** A project's page as Convex composes it: missing, or ready to render. */
export type ProjectView = FunctionReturnType<typeof api.projects.getPublished>
export type ReadyProject = Extract<ProjectView, { status: 'ready' }>

export type ProjectKind = ProjectCard['kind']
export type ProjectStage = ProjectCard['stage']

/**
 * The locales a project page in `locale` asks for: that one, then the ones
 * the site falls back to. Each project falls back on its own.
 */
function toProjectLocales(locale: Locale): Locale[] {
  return [locale, ...toFallbackLocales(locale)]
}

/** The shown projects (Lavori), live: a publish reaches open pages. */
export function projectCardsQueryOptions(locale: Locale) {
  return convexQueryOptions(api.projects.listPublished, {
    locales: toProjectLocales(locale),
  })
}

/** One project's page in `locale` (missing when unknown or hidden), live. */
export function projectQueryOptions(key: string, locale: Locale) {
  return convexQueryOptions(api.projects.getPublished, {
    key,
    locales: toProjectLocales(locale),
  })
}
