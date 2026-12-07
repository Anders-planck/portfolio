import type { RenderedText } from './to-plain-text-from-rendered-text'

/**
 * When the text's figures were last verified (pure): the oldest
 * `verifiedAt` among its metric figures, so a line that mixes figures is
 * only as fresh as its stalest one. Null when it holds no verified figure.
 */
export function toVerifiedAtFromRenderedText(
  text: RenderedText,
): number | null {
  const verifiedTimes = text.flatMap((segment) =>
    segment.kind === 'metric' ? [segment.verifiedAt] : [],
  )
  return verifiedTimes.length === 0 ? null : Math.min(...verifiedTimes)
}
