import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'

type HomeView = FunctionReturnType<typeof api.home.getPublished>

/**
 * Prose as Convex renders it (`model/metrics/render.ts`): text, a metric's
 * verified figure, or a figure that is not available.
 */
export type RenderedText = Extract<
  HomeView,
  { status: 'ready' }
>['chapters'][number]['title']

/**
 * The text a reader sees (pure): figures in place of their references, and
 * `unavailableLabel` where a metric has no verified figure, never a guessed
 * number (DATA-03).
 */
export function toPlainTextFromRenderedText(
  text: RenderedText,
  unavailableLabel: string,
): string {
  return text
    .map((segment) =>
      segment.kind === 'unavailable' ? unavailableLabel : segment.text,
    )
    .join('')
}
