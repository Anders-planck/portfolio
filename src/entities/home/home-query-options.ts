import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toFallbackLocales } from '../../shared/i18n/pick-translation'

/** Home as Convex composes it: missing, or ready to render. */
export type HomeView = FunctionReturnType<typeof api.home.getPublished>
export type ReadyHome = Extract<HomeView, { status: 'ready' }>
export type HomeChapter = ReadyHome['chapters'][number]
export type HomeSection = HomeChapter['section']

/**
 * The published Home in `locale`, each document falling back on its own to
 * the locales the site falls back to. Live: a publish reaches open pages.
 */
export function homeQueryOptions(locale: Locale) {
  return convexQueryOptions(api.home.getPublished, {
    locales: [locale, ...toFallbackLocales(locale)],
  })
}
