/** Where the Stage is on screen, as `getBoundingClientRect` gives it. */
export interface StagePlacement {
  stageTopPx: number
  stageHeightPx: number
  viewportHeightPx: number
}

/**
 * How far the reader is through the Stage (0–1): how far its top has gone up
 * out of the viewport, over the longest it can go (its height less one
 * viewport: the scene sticks to the viewport for that long). The chapters'
 * scroll ranges are shares of this, so the Block and the active chapter
 * always agree. `arrival-script.tsx` also runs it inlined by its source, so
 * it may use nothing from outside its own body.
 */
export function toStageProgress({
  stageTopPx,
  stageHeightPx,
  viewportHeightPx,
}: StagePlacement): number {
  const travelPx = stageHeightPx - viewportHeightPx
  if (travelPx <= 0) {
    return 0
  }
  return Math.min(1, Math.max(0, -stageTopPx / travelPx))
}
