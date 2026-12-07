import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toFallbackLocales } from '../../shared/i18n/pick-translation'

/** Percorso as Convex composes it: missing, or ready to render. */
export type PercorsoView = FunctionReturnType<typeof api.percorso.getPublished>
export type ReadyPercorso = Extract<PercorsoView, { status: 'ready' }>
export type PercorsoMilestone = ReadyPercorso['milestones'][number]

/** The published Percorso in `locale`, live: a publish reaches open pages. */
export function percorsoQueryOptions(locale: Locale) {
  return convexQueryOptions(api.percorso.getPublished, {
    locales: [locale, ...toFallbackLocales(locale)],
  })
}

/** The steps the CMS lists, in face order (owner only). */
export function milestoneListQueryOptions() {
  return convexQueryOptions(api.percorso.listMilestones, {})
}

export type MilestoneRow = FunctionReturnType<
  typeof api.percorso.listMilestones
>[number]

/** What the CMS editors of Percorso let the owner write (owner only). */
export function percorsoEditorLimitsQueryOptions() {
  return convexQueryOptions(api.percorso.getEditorLimits, {})
}

export type PercorsoEditorLimits = FunctionReturnType<
  typeof api.percorso.getEditorLimits
>
