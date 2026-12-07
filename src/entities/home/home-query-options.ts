import { queryOptions } from '@tanstack/react-query'
import type { FunctionArgs, FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toFallbackLocales } from '../../shared/i18n/pick-translation'

/** Home as Convex composes it: missing, or ready to render. */
export type HomeView = FunctionReturnType<typeof api.home.getPublished>
export type ReadyHome = Extract<HomeView, { status: 'ready' }>
export type HomeChapter = ReadyHome['chapters'][number]
export type HomeSection = HomeChapter['section']
export type HomePreview = FunctionReturnType<typeof api.home.getPreview>

/**
 * The locales Home asks for on a page in `locale`: that one, then the ones
 * the site falls back to. Each document falls back on its own.
 */
function toHomeLocales(locale: Locale): Locale[] {
  return [locale, ...toFallbackLocales(locale)]
}

/** The published Home in `locale`, live: a publish reaches open pages. */
export function homeQueryOptions(locale: Locale) {
  return convexQueryOptions(api.home.getPublished, {
    locales: toHomeLocales(locale),
  })
}

/**
 * Home with the draft a preview token names, in `locale`. It reads through
 * an action (the token's expiry is checked on every read), so the caller
 * hands in the action from `useAction(api.home.getPreview)`.
 */
export function homePreviewQueryOptions(
  getPreview: (
    args: FunctionArgs<typeof api.home.getPreview>,
  ) => Promise<HomePreview>,
  { token, locale }: { token: string; locale: Locale },
) {
  return queryOptions({
    queryKey: ['home-preview', token, locale],
    queryFn: () => getPreview({ token, locales: toHomeLocales(locale) }),
    retry: false,
  })
}

/** The limits Home's CMS editors use for their inputs (owner only). */
export function homeEditorLimitsQueryOptions() {
  return convexQueryOptions(api.home.getEditorLimits, {})
}

export type HomeEditorLimits = FunctionReturnType<
  typeof api.home.getEditorLimits
>
