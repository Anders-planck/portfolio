import { useHeldBackState } from '../../entities/draft/leave-guard'
import type { GlossaryDraft } from './glossary-form'

const isTyped = (draft: GlossaryDraft | undefined) =>
  draft !== undefined &&
  [draft.term, draft.en, draft.fr, draft.de].some((text) => text.trim() !== '')

/**
 * The glossary's new term, kept by the page while its panel is closed. As in
 * Regole, leaving the screen with one typed asks first; leaving never adds it.
 */
export function useKeptGlossaryDraft() {
  const draft = useHeldBackState<GlossaryDraft | undefined>(undefined, isTyped)
  return [draft.value, draft.set] as const
}
