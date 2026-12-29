import { useHeldBackState } from '../../entities/draft/leave-guard'
import { type CountDraft, toTodayIsoDate } from './count-fields'
import { isAnyTyped, NO_KEPT_DRAFTS } from './kept-drafts'
import type { NewSourceForm } from './to-metric-definition-from-form'

/**
 * Half-written counts and sources outlive their panel while the screen is
 * open. Leaving the screen with one asks first, panel open or not; leaving
 * never records a count or creates a source: only their buttons do.
 */
export function useKeptDrafts() {
  const kept = useHeldBackState(NO_KEPT_DRAFTS, (drafts) =>
    isAnyTyped(drafts, toTodayIsoDate()),
  )
  return {
    keptCounts: kept.value.counts,
    keptForm: kept.value.form,
    keepCount: (key: string, count: CountDraft | undefined) => {
      const latest = kept.read()
      kept.set({ ...latest, counts: { ...latest.counts, [key]: count } })
    },
    keepForm: (form: NewSourceForm | undefined) => {
      kept.set({ ...kept.read(), form })
    },
  }
}
