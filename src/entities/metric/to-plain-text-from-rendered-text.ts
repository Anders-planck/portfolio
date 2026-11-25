/**
 * Prose as Convex renders it (`model/metrics/render.ts`): text, a metric's
 * verified figure, or a figure that is not available.
 */
export type RenderedSegment =
  | { kind: 'text'; text: string }
  | { kind: 'metric'; key: string; text: string; verifiedAt: number }
  | { kind: 'unavailable'; key: string }

export type RenderedText = readonly RenderedSegment[]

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
